"""Offline contract checks for support routing. Only the external services are simulated."""

import asyncio
import json
import math
from dataclasses import dataclass
from time import perf_counter
from unittest.mock import AsyncMock, Mock

import pytest

from app.agents.graph import SupportAgentGraph
from app.services.llm_service import LLMService
from app.services.retrieval_service import RetrievalResult, RetrievalService
from app.services.search_service import SearchService, TavilyResult

DOC = "https://docs.example.org/setup"
API = "https://docs.example.org/api"
UNKNOWN = "https://unretrieved.example.org/tips"


@dataclass(frozen=True)
class Ticket:
    name: str
    text: str
    escalate: bool
    kb_score: float | None = None
    web: tuple[str, ...] = ()
    cited: tuple[str, ...] = ()
    expected: tuple[str, ...] = ()
    search: bool = True
    sentiment: str = "neutral"
    model_score: float = 0.95
    kb_error: bool = False
    model_error: bool = False


CASES = [
    Ticket("internal article", "Where is SSO setup?", False, kb_score=0.94, search=False),
    Ticket("no evidence", "Can I change an invoice?", True, model_score=1.0),
    Ticket("web citation", "Help with a 401 error", False, web=(DOC, API), cited=(API,), expected=(API,)),
    Ticket("invented citation", "Why is login slow?", True, web=(DOC,), cited=(UNKNOWN,)),
    Ticket("no citation", "What caused the 500 error?", True, web=(DOC,)),
    Ticket("partial match", "How do I use the API?", True, web=(DOC,), cited=(UNKNOWN, DOC), expected=(DOC,)),
    Ticket(
        "ordered distinct links", "Explain API login", False, web=(DOC, API), cited=(API, API, DOC), expected=(API, DOC)
    ),
    Ticket("weak evidence", "How do I sync my profile?", True, kb_score=0.32, model_score=0.5),
    Ticket("frustrated", "SSO is frustrating!", True, kb_score=0.98, search=False, sentiment="frustrated"),
    Ticket("required web missing", "SSO error 401", True, kb_score=0.97),
    Ticket("tool recovery", "Sign in help", False, kb_error=True, web=(DOC,), cited=(DOC,), expected=(DOC,)),
    Ticket("model fallback", "Setup failed", False, model_error=True, web=(API, DOC), expected=(API,)),
]


async def evaluate(ticket: Ticket):
    kb = AsyncMock(spec=RetrievalService)
    kb.retrieve_relevant_articles.return_value = []
    if ticket.kb_error:
        kb.retrieve_relevant_articles.side_effect = TimeoutError("private service details")
    elif ticket.kb_score is not None:
        kb.retrieve_relevant_articles.return_value = [
            RetrievalResult(
                article_id="setup", title="Setup", category="faq", content="Open settings.", score=ticket.kb_score
            )
        ]
    web = AsyncMock(spec=SearchService)
    web.search.return_value = [TavilyResult(title="Guide", url=url, snippet="Open settings.") for url in ticket.web]
    model = AsyncMock()
    model.model_name = "offline-fixture"
    model.ainvoke.return_value = Mock(
        content=json.dumps(
            {
                "reply": "Open settings.",
                "sources": ticket.cited,
                "sentiment": ticket.sentiment,
                "confidenceScore": ticket.model_score,
            }
        )
    )
    if ticket.model_error:
        model.ainvoke.side_effect = TimeoutError("provider unavailable")
    llm = Mock(spec=LLMService)
    llm.get_model_with_fallback.return_value = (model, "gemini")
    graph = SupportAgentGraph(llm, kb, web)
    start = perf_counter()
    result = await graph.execute(text=ticket.text, provider="gemini", db=Mock())
    elapsed = (perf_counter() - start) * 1000
    return result, web.search.await_count, elapsed


@pytest.mark.parametrize("ticket", CASES, ids=lambda case: case.name)
async def test_ticket_quality(ticket: Ticket):
    result, searches, _ = await evaluate(ticket)
    assert searches == int(ticket.search)
    assert result.draft.sources == list(ticket.expected)
    assert bool(result.escalation) == ticket.escalate
    if ticket.kb_error:
        assert result.telemetry["toolExecutions"][0]["status"] == "failed"
        assert "private service details" not in json.dumps(result.telemetry)
    if ticket.escalate and ticket.sentiment == "neutral":
        assert result.blended_confidence < 0.70


async def report():
    latencies = []
    citation_matches = routes = tp = fp = fn = 0
    failures = []
    for ticket in CASES:
        result, searches, ms = await evaluate(ticket)
        latencies.append(ms)
        escalated = bool(result.escalation)
        matches = result.draft.sources == list(ticket.expected)
        routed = searches == int(ticket.search)
        citation_matches += matches
        routes += routed
        tp += escalated and ticket.escalate
        fp += escalated and not ticket.escalate
        fn += ticket.escalate and not escalated
        if not matches or not routed or escalated != ticket.escalate:
            failures.append(ticket.name)
    latencies.sort()

    def percentile(q):
        return round(latencies[math.ceil(q * len(CASES)) - 1], 2)

    print(
        json.dumps(
            {
                "mode": "offline fixtures",
                "tickets": len(CASES),
                "citation_list_exact_matches": citation_matches,
                "correct_search_routes": routes,
                "escalation": {
                    "tp": tp,
                    "fp": fp,
                    "fn": fn,
                    "precision": tp / max(1, tp + fp),
                    "recall": tp / max(1, tp + fn),
                },
                "graph_ms": {"p50": percentile(0.50), "p95": percentile(0.95)},
                "failed_cases": failures,
            },
            indent=2,
        )
    )
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(asyncio.run(report()))
