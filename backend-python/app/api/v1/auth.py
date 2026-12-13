"""
Authentication endpoints with authentic Scalekit OAuth and dev testing.
"""

from __future__ import annotations

import json
import logging
import random
import secrets
import string
from typing import Any
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import (
    SessionUser,
    _cookie_options,
    clear_session_cookie,
    read_session_cookie,
    set_session_cookie,
)

try:
    from scalekit import AuthorizationUrlOptions, CodeAuthenticationOptions, ScalekitClient
except ImportError:
    ScalekitClient = None
    AuthorizationUrlOptions = None
    CodeAuthenticationOptions = None

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["auth"])


class E2ELoginRequest(BaseModel):
    email: str = Field(default="e2e@test.local")
    name: str = Field(default="E2E Lead Support")
    id: str = Field(default="")
    role: str = Field(default="agent")


class UserResponse(BaseModel):
    user: dict[str, Any]


class OkResponse(BaseModel):
    ok: bool = True


def require_auth(request: Request, settings: Settings = Depends(get_settings)) -> SessionUser:
    user = read_session_cookie(request, settings)
    if user is None:
        raise UnauthorizedError()
    return user


def require_agent_or_admin(user: SessionUser = Depends(require_auth)) -> SessionUser:
    if user.role not in ("agent", "admin"):
        raise ForbiddenError("Access forbidden: Support agent or administrator role required")
    return user


def require_admin(user: SessionUser = Depends(require_auth)) -> SessionUser:
    if user.role != "admin":
        raise ForbiddenError("Access forbidden: Administrator role required")
    return user


def _setting(value: str) -> str:
    """Ignore surrounding whitespace and one pair of quotes pasted into a hosting dashboard."""
    value = value.strip()
    if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
        return value[1:-1].strip()
    return value


def _callback_url(settings: Settings) -> str:
    return _setting(settings.backend_url).rstrip("/") + "/auth/callback"


def _oauth_client(settings: Settings) -> Any:
    env_url = _setting(settings.scalekit_environment_url).rstrip("/")
    client_id = _setting(settings.scalekit_client_id)
    secret = _setting(settings.scalekit_client_secret)
    origin = urlsplit(env_url)
    if (
        not ScalekitClient
        or origin.scheme != "https"
        or not origin.hostname
        or origin.username is not None
        or origin.path
        or origin.query
        or origin.fragment
        or origin.hostname == "your-domain.scalekit.dev"
        or client_id in {"", "skc_your_client_id", "your_scalekit_client_id"}
        or secret in {"", "your_scalekit_client_secret"}
    ):
        raise ValueError("Incomplete Scalekit configuration")
    # The SDK authenticates the application during construction. A rejected
    # client cannot complete a login, even if an authorize URL can be built.
    return ScalekitClient(env_url=env_url, client_id=client_id, client_secret=secret)


def _invalid_client(exc: Exception) -> bool:
    # The Python SDK wraps a requests.Response in its server exception.
    response = getattr(exc, "response", None)
    if response is None and exc.args:
        response = exc.args[0]
    try:
        return response.json().get("error") == "invalid_client"
    except (ValueError, AttributeError, TypeError):
        return False


def _sso_unavailable(request: Request, exc: Exception) -> Response:
    if _invalid_client(exc):
        logger.error("Scalekit invalid_client. Check the environment URL, client ID and active secret together.")
    else:
        logger.error(
            "Scalekit sign-in unavailable (%s). Check server configuration and provider health.", type(exc).__name__
        )
    message = "Workspace sign-in is unavailable. Ask your administrator to check the Scalekit configuration."
    if "text/html" not in request.headers.get("accept", ""):
        return JSONResponse({"error": message, "detail": None}, status_code=503, headers={"Cache-Control": "no-store"})
    return HTMLResponse(
        '<!doctype html><html lang="en"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        "<title>SupportDesk · Sign-in unavailable</title>"
        '<body style="background:#090a0e;color:#faf5ef;font:16px/1.6 system-ui;padding:8%">'
        '<strong style="color:#ff935e">SupportDesk AI</strong><h1>Sign-in unavailable</h1>'
        "<p>We couldn’t connect to your workspace’s sign-in service. Ask your administrator to check "
        "the Scalekit configuration, then try again.</p>"
        '<a href="/auth/login" style="color:#ff935e">Start a new sign-in</a></body></html>',
        status_code=503,
        headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"},
    )


@router.get("/login")
async def login(request: Request, settings: Settings = Depends(get_settings)) -> Response:
    """Set state and redirect only after the application authenticates with Scalekit."""
    state = secrets.token_hex(16)
    try:
        client = await run_in_threadpool(_oauth_client, settings)
        options = AuthorizationUrlOptions()
        options.state = state
        options.prompt = "login"
        auth_url = client.get_authorization_url(redirect_uri=_callback_url(settings), options=options)
    except Exception as exc:
        return _sso_unavailable(request, exc)

    res = RedirectResponse(url=auth_url, status_code=302, headers={"Cache-Control": "no-store"})
    res.set_cookie("sp_oauth_state", state, max_age=1200, **_cookie_options(settings, request=request))
    return res


@router.get("/callback")
async def callback(
    request: Request,
    response: Response,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    settings: Settings = Depends(get_settings),
) -> Response:
    frontend_target = _setting(settings.frontend_url.split(",")[0]).rstrip("/")
    if error:
        raise UnauthorizedError("Sign-in was declined. Start a new sign-in to try again.")

    # 1. State validation: state parameter MUST match the stored state in cookie
    stored_state = request.cookies.get("sp_oauth_state")
    if not stored_state or not state or stored_state != state:
        logger.warning("OAuth state mismatch or missing")
        raise UnauthorizedError("OAuth state validation failed: missing or mismatched state parameter")

    # 2. Authorization code validation
    if not code:
        raise UnauthorizedError("Missing OAuth authorization code")

    try:
        client = await run_in_threadpool(_oauth_client, settings)
    except Exception as exc:
        return _sso_unavailable(request, exc)

    try:
        auth_res = await run_in_threadpool(
            client.authenticate_with_code,
            code=code,
            redirect_uri=_callback_url(settings),
            options=CodeAuthenticationOptions(),
        )

        u_dict = auth_res.get("user") if isinstance(auth_res, dict) else getattr(auth_res, "user", None)
        if not u_dict:
            raise UnauthorizedError("No user profile returned from OAuth verification")

        if isinstance(u_dict, dict):
            u_id = str(u_dict.get("id") or u_dict.get("sub") or "")
            u_email = str(u_dict.get("email") or "")
            u_name = str(u_dict.get("name") or u_dict.get("username") or u_email.split("@")[0])
            u_role = str(u_dict.get("role") or "")
        else:
            u_id = str(getattr(u_dict, "id", "") or getattr(u_dict, "sub", ""))
            u_email = str(getattr(u_dict, "email", ""))
            u_name = str(getattr(u_dict, "name", "") or getattr(u_dict, "username", "") or u_email.split("@")[0])
            u_role = str(getattr(u_dict, "role", ""))

        if not u_id or not u_email:
            raise UnauthorizedError("OAuth provider returned incomplete user credentials")

        # Role determination
        if not u_role:
            admin_list = [e.strip().lower() for e in settings.admin_emails.split(",") if e.strip()]
            agent_list = [e.strip().lower() for e in settings.agent_emails.split(",") if e.strip()]
            if u_email.lower() in admin_list or "admin" in u_email.lower():
                u_role = "admin"
            elif u_email.lower() in agent_list or any(k in u_email.lower() for k in ["agent", "support", "lead"]):
                u_role = "agent"
            else:
                u_role = settings.default_user_role

        user_info = SessionUser(id=u_id, email=u_email, name=u_name, role=u_role)
        logger.info("Authenticated Scalekit session")
    except UnauthorizedError:
        raise
    except Exception as exc:
        if _invalid_client(exc):
            return _sso_unavailable(request, exc)
        logger.warning("Scalekit code exchange failed (%s)", type(exc).__name__)
        raise UnauthorizedError("Sign-in could not be completed. Please start a new sign-in.") from None

    # Only the configured frontend may receive the popup notification.
    frontend_json = json.dumps(frontend_target).replace("<", "\\u003c")
    html_content = f"""
    <!DOCTYPE html>
    <html>
      <head>
        <title>Authentication Successful</title>
        <meta http-equiv="Cross-Origin-Opener-Policy" content="unsafe-none">
        <style>
          body {{ background: #0A0A0F; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }}
          .card {{ text-align: center; }}
        </style>
      </head>
      <body>
        <div class="card">
          <h3 style="color:#a78bfa; margin-bottom:8px;">Authentication Complete</h3>
          <p style="color:#94a3b8; font-size:14px;">Connecting to your workspace...</p>
        </div>
        <script>
          try {{
            if (window.opener && !window.opener.closed) {{
              window.opener.postMessage({{ type: "SCALEKIT_AUTH_SUCCESS" }}, {frontend_json});
              setTimeout(() => {{
                try {{ window.close(); }} catch(e) {{}}
              }}, 150);
            }} else {{
              window.location.href = {frontend_json} + "/support";
            }}
          }} catch(e) {{
            window.location.href = {frontend_json} + "/support";
          }}
        </script>
      </body>
    </html>
    """
    res = HTMLResponse(content=html_content, headers={"Cache-Control": "no-store", "Referrer-Policy": "no-referrer"})
    res.headers["Cross-Origin-Opener-Policy"] = "unsafe-none"
    res.headers["Cross-Origin-Embedder-Policy"] = "unsafe-none"
    set_session_cookie(res, user_info, settings, request=request)
    opts = _cookie_options(settings, request=request)
    res.delete_cookie(
        "sp_oauth_state",
        path=opts.get("path", "/"),
        secure=opts.get("secure", False),
        httponly=opts.get("httponly", True),
        samesite=opts.get("samesite", "lax"),
    )
    return res


@router.get("/me")
async def get_me(user: SessionUser = Depends(require_auth)) -> UserResponse:
    return UserResponse(user={"id": user.id, "email": user.email, "name": user.name, "role": user.role})


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    settings: Settings = Depends(get_settings),
) -> OkResponse:
    clear_session_cookie(response, settings, request=request)
    return OkResponse()


@router.post("/e2e/login")
async def e2e_login(
    body: E2ELoginRequest,
    request: Request,
    response: Response,
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    if settings.is_production or not settings.e2e_test_mode:
        raise UnauthorizedError("Not found")

    user_id = (
        body.id.strip()
        if body.id.strip()
        else "usr_" + "".join(random.choices(string.ascii_lowercase + string.digits, k=7))
    )
    email = body.email.strip() or "e2e@test.local"
    name = body.name.strip() or "E2E Lead Support"
    user = SessionUser(id=user_id, email=email, name=name, role=body.role)
    token = set_session_cookie(response, user, settings, request=request)

    logger.info("E2E login issued for %s (%s, role=%s)", email, user_id, user.role)
    return {"ok": True, "token": token, "user": {"id": user_id, "email": email, "name": name, "role": user.role}}


@router.post("/e2e/logout")
async def e2e_logout(
    response: Response,
    settings: Settings = Depends(get_settings),
) -> OkResponse:
    if settings.is_production or not settings.e2e_test_mode:
        raise UnauthorizedError("Not found")

    clear_session_cookie(response, settings)
    return OkResponse()
