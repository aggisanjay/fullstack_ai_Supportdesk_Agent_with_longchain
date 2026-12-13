from unittest.mock import patch

import pytest
from httpx import AsyncClient
from requests import Response

from app.api.v1 import auth
from app.core.config import get_settings


@pytest.fixture
def configured(client: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> AsyncClient:
    config = get_settings()
    client.base_url = "https://testserver"
    monkeypatch.setattr(config, "scalekit_environment_url", " https://test.example.invalid/ ")
    monkeypatch.setattr(config, "scalekit_client_id", ' "app-id" ')
    monkeypatch.setattr(config, "scalekit_client_secret", " test-secret\n")
    monkeypatch.setattr(config, "backend_url", "https://backend.example.invalid/")
    return client


@pytest.mark.asyncio
async def test_login_stops_at_client_rejection(configured: AsyncClient) -> None:
    # Exercise SDK initialization without making a network call.
    rejection = Response()
    rejection.status_code = 401
    rejection.reason = "Unauthorized"
    rejection._content = b'{"error":"invalid_client","error_description":"private provider diagnostics"}'
    with patch("requests.post", return_value=rejection) as post:
        response = await configured.get("/auth/login", headers={"Accept": "text/html"})
        assert post.call_args.kwargs["data"]["grant_type"] == "client_credentials"
    assert response.status_code == 503
    assert "location" not in response.headers
    assert "sp_oauth_state" not in response.cookies
    assert "Sign-in unavailable" in response.text
    assert "private provider diagnostics" not in response.text


@pytest.mark.asyncio
async def test_missing_secret_never_redirects(configured: AsyncClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(get_settings(), "scalekit_client_secret", " ")
    with patch.object(auth, "ScalekitClient") as client:
        response = await configured.get("/auth/login")
    client.assert_not_called()
    assert response.status_code == 503
    assert "location" not in response.headers


@pytest.mark.asyncio
async def test_successful_login_reuses_normalized_settings(configured: AsyncClient) -> None:
    with patch.object(auth, "ScalekitClient") as sdk:
        oauth = sdk.return_value
        oauth.get_authorization_url.return_value = "https://test.example.invalid/oauth/authorize"
        oauth.authenticate_with_code.return_value = {"user": {"id": "u_1", "email": "one@example.com"}}
        start = await configured.get("/auth/login")
        assert start.status_code == 302
        state = start.cookies["sp_oauth_state"]
        assert state == oauth.get_authorization_url.call_args.kwargs["options"].state
        response = await configured.get("/auth/callback", params={"state": state, "code": "one-time"})
        for call in sdk.call_args_list:
            assert call.kwargs == {
                "env_url": "https://test.example.invalid",
                "client_id": "app-id",
                "client_secret": "test-secret",
            }
        for method in (oauth.get_authorization_url, oauth.authenticate_with_code):
            assert method.call_args.kwargs["redirect_uri"] == "https://backend.example.invalid/auth/callback"
    assert response.status_code == 200
    assert "session" in response.cookies
    assert "sp_oauth_state" not in configured.cookies
    assert (await configured.get("/auth/me")).json()["user"]["id"] == "u_1"


@pytest.mark.asyncio
@pytest.mark.parametrize(("code", "expected"), [("invalid_client", 503), ("invalid_grant", 401)])
async def test_callback_does_not_expose_provider_errors(configured: AsyncClient, code: str, expected: int) -> None:
    rejection = Response()
    rejection.status_code = 401
    rejection.reason = "Unauthorized"
    rejection._content = ('{"error":"' + code + '","error_description":"private diagnostics"}').encode()
    from scalekit.common.exceptions import ScalekitServerException

    configured.cookies.set("sp_oauth_state", "same-state")
    with patch.object(auth, "ScalekitClient") as sdk:
        sdk.return_value.authenticate_with_code.side_effect = ScalekitServerException.promote(rejection)
        response = await configured.get("/auth/callback", params={"state": "same-state", "code": "one-time"})
    assert response.status_code == expected
    assert "session" not in response.cookies
    assert "private diagnostics" not in response.text
    assert "GRPC" not in response.text
