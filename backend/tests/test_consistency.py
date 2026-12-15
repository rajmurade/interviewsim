import pytest

from app.engine.consistency import DIMENSIONS, DimensionSpread, dimension_spreads
from app.schemas.evaluation import EvaluationOutput


def _output(**scores: int) -> EvaluationOutput:
    values = {dimension: 7 for dimension in DIMENSIONS}
    values.update(scores)
    return EvaluationOutput.model_validate(
        {
            "scores": values,
            "correct_concepts": [],
            "missing_concepts": [],
            "incorrect_claims": [],
            "understanding_level": "good",
            "next_action": "next_topic",
            "interviewer_reply": "Good, that covers it.",
            "follow_up_question": None,
            "topic": "fundamentals",
            "feedback": "Feedback.",
        }
    )


def test_spread_of_two_is_not_flagged():
    spreads = dimension_spreads(11, [_output(correctness=6), _output(correctness=8)])

    by_dimension = {spread.dimension: spread for spread in spreads}
    assert by_dimension["correctness"] == DimensionSpread(
        answer_id=11,
        dimension="correctness",
        minimum=6,
        maximum=8,
        spread=2,
        flagged=False,
    )
    assert not any(spread.flagged for spread in spreads)


def test_spread_above_two_is_flagged():
    spreads = dimension_spreads(12, [_output(understanding=4), _output(understanding=7)])

    by_dimension = {spread.dimension: spread for spread in spreads}
    assert by_dimension["understanding"].spread == 3
    assert by_dimension["understanding"].flagged
    assert [spread.dimension for spread in spreads if spread.flagged] == ["understanding"]


def test_one_evaluation_is_all_zeros_in_dimension_order():
    spreads = dimension_spreads(13, [_output()])

    assert [spread.dimension for spread in spreads] == list(DIMENSIONS)
    assert all((spread.minimum, spread.maximum, spread.spread) == (7, 7, 0) for spread in spreads)
    assert not any(spread.flagged for spread in spreads)


def test_no_evaluations_is_rejected():
    with pytest.raises(ValueError):
        dimension_spreads(14, [])
