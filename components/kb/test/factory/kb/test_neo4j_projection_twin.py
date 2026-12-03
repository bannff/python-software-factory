"""KB reads ignore the Graph projection's scoped KBDocument twin (#535)."""
from __future__ import annotations

from unittest.mock import patch

from factory.kb.runtime.retrieval.neo4j_embedding import NoOpKBEmbedder
from factory.kb.runtime.retrieval.neo4j_vector import Neo4jVectorConfig, Neo4jVectorStore

_REAL = {"id": "a664", "content": "runbook text", "source": "runbook.md"}
_TWIN = {"id": "kb~bG9jYWw~bG9jYWwtb3BlcmF0b3I~YTY2NA", "source_system": "kb", "local_id": "a664"}


def _store() -> Neo4jVectorStore:
    with patch("factory.kb.runtime.retrieval.neo4j_vector.GraphDatabase"), \
         patch.object(Neo4jVectorStore, "_ensure_index"):
        return Neo4jVectorStore(Neo4jVectorConfig(), embedder=NoOpKBEmbedder())


def test_get_hides_the_projection_twin_and_keeps_the_real_document() -> None:
    store = _store()
    with patch.object(store, "_run", return_value=[{"n": _TWIN}]):
        assert store.get(_TWIN["id"]) is None
    with patch.object(store, "_run", return_value=[{"n": _REAL}]):
        assert store.get("a664").source == "runbook.md"


def test_list_and_text_search_filter_projection_nodes_in_cypher() -> None:
    store = _store()
    with patch.object(store, "_run", return_value=[]) as run:
        store.list_documents()
        store.search("runbook")
    for call in run.call_args_list:
        assert "n.source_system IS NULL" in call.args[0]


def test_search_results_carry_the_stored_source() -> None:
    store = _store()
    hit = {"id": "a664", "content": "runbook text", "score": 0.5, "node": _REAL}
    with patch.object(store, "_run", return_value=[hit]):
        assert store.search("runbook")[0].metadata["source"] == "runbook.md"
