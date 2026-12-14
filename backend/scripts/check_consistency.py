"""Check how stable the evaluator is across repeated calls for one session.

Reads stored answers and evaluates each one ``--repeats`` times through the
model directly. Nothing is written to the database; every repeat is billable.
"""

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select

from app.core.config import settings
from app.database.db import SessionLocal
from app.database.models import InterviewSession, Question, Response
from app.engine.consistency import dimension_spreads
from app.engine.evaluation_engine import EvaluationError, evaluate_answer
from app.services.llm_service import LLMError, OpenRouterLLMClient


def _print_table(rows) -> None:
    header = f"{'answer':>6}  {'dimension':<22} {'min':>3} {'max':>3} {'spread':>6}  flag"
    print(header)
    print("-" * len(header))
    for row in rows:
        flag = "  <<<" if row.flagged else ""
        print(
            f"{row.answer_id:>6}  {row.dimension:<22} {row.minimum:>3} "
            f"{row.maximum:>3} {row.spread:>6}{flag}"
        )


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--session-id", type=int, required=True)
    parser.add_argument("--repeats", type=int, default=3)
    args = parser.parse_args(argv)
    if args.repeats < 1:
        parser.error("--repeats must be at least 1")

    if not settings.LLM_API_KEY or not settings.LLM_MODEL:
        print(
            "LLM is not configured: set LLM_API_KEY and LLM_MODEL in .env first.",
            file=sys.stderr,
        )
        return 2

    with SessionLocal() as db:
        interview = db.get(InterviewSession, args.session_id)
        if interview is None:
            print(f"Session {args.session_id} was not found.", file=sys.stderr)
            return 2
        rows = db.execute(
            select(Response, Question)
            .join(Question, Response.question_id == Question.question_id)
            .where(Response.session_id == args.session_id)
            .order_by(Response.response_id)
        ).all()

    if not rows:
        print(f"Session {args.session_id} has no stored answers.", file=sys.stderr)
        return 2

    llm = OpenRouterLLMClient(
        api_key=settings.LLM_API_KEY,
        model=settings.LLM_MODEL,
        base_url=settings.LLM_BASE_URL,
    )

    spreads = []
    for answer, question in rows:
        text = answer.response_text or answer.response_transcript or ""
        outputs = []
        for attempt in range(args.repeats):
            try:
                outputs.append(evaluate_answer(llm, question, interview, text))
            except (LLMError, EvaluationError) as exc:
                print(
                    f"Answer {answer.response_id}, repeat {attempt + 1} failed: {exc}",
                    file=sys.stderr,
                )
                return 2
        spreads.extend(dimension_spreads(answer.response_id, outputs))

    _print_table(spreads)
    print(f"\n{args.repeats} billable call(s) per answer; spread > 2 is flagged.")
    return 1 if any(row.flagged for row in spreads) else 0


if __name__ == "__main__":
    raise SystemExit(main())
