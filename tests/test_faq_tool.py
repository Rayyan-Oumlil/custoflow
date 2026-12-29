from agents.claude_agent import _functions
from agents.faq_agent import faq_agent
from tools import faq_tool


def test_the_agent_reads_every_article_whatever_the_language():
    result = faq_tool.read_faq()

    assert result["status"] == "success"
    assert len(result["articles"]) == len(faq_tool._load_faq_data()) >= 50
    assert any("30 days from the date of delivery" in a["answer"] for a in result["articles"])
    assert all(set(a) == {"question", "answer"} for a in result["articles"])
    assert faq_tool.read_faq in _functions(faq_agent)


def test_the_return_window_always_counts_from_delivery():
    text = " ".join(a["answer"] for a in faq_tool.read_faq()["articles"])

    assert "30 days of purchase" not in text


def test_a_missing_knowledge_base_is_an_error_not_an_invented_policy(monkeypatch, tmp_path):
    monkeypatch.setattr(faq_tool, "FAQ_FILE", tmp_path / "none.json")

    assert faq_tool.read_faq()["status"] == "error"
