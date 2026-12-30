"""Copies the training numbers from the laptop app into js/config.js.
Run again after changing ../climbing-finger-coach/core/config.py."""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent.parent / "climbing-finger-coach"))
from core import config as c, planner  # noqa: E402

data = {k: getattr(c, k) for k in dir(c) if k.isupper() and k != "V"}
data["LABELS"] = planner.LABELS
text = json.dumps(data, indent=1, ensure_ascii=False, default=sorted)
(HERE.parent / "js" / "config.js").write_text(
    "// Made by tests/export_config.py from the laptop app. Cautious defaults, not proven thresholds.\n"
    f"export default {text};\n", encoding="utf-8")
