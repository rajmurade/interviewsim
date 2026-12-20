"""Builds presentation/InterviewSim_Presentation.pptx from the slide modules.

Run: backend\\.venv\\Scripts\\python.exe presentation\\build_deck.py
Edit text in slides_a.py / slides_b.py / slides_c.py and re-run to regenerate.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from pptx import Presentation  # noqa: E402
from pptx.util import Inches  # noqa: E402

import deck_kit as kit  # noqa: E402
import slides_a  # noqa: E402
import slides_b  # noqa: E402
import slides_c  # noqa: E402


def main():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    for builder in slides_a.ALL + slides_b.ALL + slides_c.ALL:
        builder(prs)
    kit.resolve_links()
    for slide in prs.slides:
        kit.add_fade(slide)
    cp = prs.core_properties
    cp.title = "InterviewSim — AI Interview Simulator"
    cp.subject = "College project presentation — six-stage structure"
    cp.author = "InterviewSim project"
    cp.keywords = "InterviewSim, AI interview simulator, FastAPI, React, LLM, project presentation"
    out = kit.HERE / "InterviewSim_Presentation.pptx"
    prs.save(str(out))
    print("saved", out, "slides:", len(prs.slides))


if __name__ == "__main__":
    main()
