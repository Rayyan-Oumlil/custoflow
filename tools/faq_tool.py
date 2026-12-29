"""The support articles. All of them fit in a few thousand tokens, so the agent reads them instead of searching."""
import json
import logging
from pathlib import Path
from typing import Any, Dict, List

logger = logging.getLogger(__name__)

FAQ_FILE = Path(__file__).parent.parent / "knowledge" / "faq.json"  # not in data/, which is a volume on the server and would keep an old copy


def _load_faq_data() -> List[Dict]:
    try:
        return json.loads(FAQ_FILE.read_text(encoding="utf-8")).get("faqs", [])
    except (OSError, ValueError):
        logger.exception("The FAQ file %s cannot be read", FAQ_FILE)
        return []


def read_faq() -> Dict[str, Any]:
    """
    Read every support article: returns, refunds, exchanges, shipping, payment, warranty, account.

    The articles are in English and apply to customers in any language. Find the ones that answer the
    question and reply in the customer's language.

    Returns:
        {"status": "success", "articles": [{"question": "...", "answer": "..."}]} or
        {"status": "error", "error_message": "..."}
    """
    articles = [{"question": f["question"], "answer": f["answer"]} for f in _load_faq_data()]
    if not articles:
        return {"status": "error", "error_message": "The support articles are not available right now"}
    return {"status": "success", "articles": articles}
