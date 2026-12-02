import pytest

from backend.app.rules.weather_rules import evaluate_weather_rules

SAMPLE_RULES = {
    "max_wind_kmh_caution": 25.0,
    "max_wind_kmh_nogo": 40.0,
    "max_rain_mm_caution": 2.0,
    "max_rain_mm_nogo": 10.0,
    "min_temp_c": 5.0,
    "max_temp_c": 42.0,
    "max_age_minutes": 60.0,
}


@pytest.mark.parametrize(
    "wind_kmh, expected",
    [(24.9, "GO"), (25.0, "CAUTION"), (39.9, "CAUTION"), (40.0, "NO-GO")],
)
def test_wind_boundaries(wind_kmh: float, expected: str) -> None:
    decision, reasons = evaluate_weather_rules(28.0, wind_kmh, 0.0, 10.0, SAMPLE_RULES)
    assert decision == expected
    assert len(reasons) >= 1


@pytest.mark.parametrize("age_minutes, expected", [(60.0, "GO"), (61.0, "CAUTION")])
def test_stale_data_boundary(age_minutes: float, expected: str) -> None:
    decision, _ = evaluate_weather_rules(28.0, 10.0, 0.0, age_minutes, SAMPLE_RULES)
    assert decision == expected


def test_nogo_overrides_caution() -> None:
    decision, reasons = evaluate_weather_rules(45.0, 42.0, 0.0, 90.0, SAMPLE_RULES)
    assert decision == "NO-GO"
    assert len(reasons) == 3


def test_nan_metric_raises_value_error() -> None:
    with pytest.raises(ValueError):
        evaluate_weather_rules(float("nan"), 10.0, 0.0, 5.0, SAMPLE_RULES)
