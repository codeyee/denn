import json
from pathlib import Path

GOLD_CASES = Path(__file__).parent / "jev_moderation_gold_cases_v2.json"


def load_gold_cases():
    return json.loads(GOLD_CASES.read_text(encoding="utf-8"))
