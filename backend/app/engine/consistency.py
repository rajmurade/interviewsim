from collections.abc import Sequence
from dataclasses import dataclass

from app.schemas.evaluation import EvaluationOutput

DIMENSIONS = (
    "correctness",
    "understanding",
    "completeness",
    "reasoning",
    "practical_application",
    "communication",
)


@dataclass(frozen=True)
class DimensionSpread:
    answer_id: int
    dimension: str
    minimum: int
    maximum: int
    spread: int
    flagged: bool


def dimension_spreads(
    answer_id: int,
    evaluations: Sequence[EvaluationOutput],
    threshold: int = 2,
) -> list[DimensionSpread]:
    """Min/max/spread per dimension for repeated evaluations of one answer."""
    if not evaluations:
        raise ValueError("at least one evaluation is required")

    spreads = []
    for dimension in DIMENSIONS:
        values = [getattr(evaluation.scores, dimension) for evaluation in evaluations]
        minimum, maximum = min(values), max(values)
        spread = maximum - minimum
        spreads.append(
            DimensionSpread(
                answer_id=answer_id,
                dimension=dimension,
                minimum=minimum,
                maximum=maximum,
                spread=spread,
                flagged=spread > threshold,
            )
        )
    return spreads
