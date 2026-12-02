import math
from typing import Any

from backend.app.core.config import extract_numeric


def evaluate_weather_rules(
    temp_c: float,
    wind_kmh: float,
    rain_mm: float,
    age_minutes: float,
    rules: dict[str, Any],
) -> tuple[str, list[str]]:
    """Evaluate GO/CAUTION/NO-GO weather decision deterministically from YAML rules."""
    if not all(math.isfinite(v) for v in (temp_c, wind_kmh, rain_mm, age_minutes)):
        raise ValueError("Weather metrics must be finite numbers")

    max_wind_caution = extract_numeric(rules["max_wind_kmh_caution"])
    max_wind_nogo = extract_numeric(rules["max_wind_kmh_nogo"])
    max_rain_caution = extract_numeric(rules["max_rain_mm_caution"])
    max_rain_nogo = extract_numeric(rules["max_rain_mm_nogo"])
    min_temp = extract_numeric(rules["min_temp_c"])
    max_temp = extract_numeric(rules["max_temp_c"])
    max_age = extract_numeric(rules["max_age_minutes"])

    nogo: list[str] = []
    caution: list[str] = []

    if wind_kmh >= max_wind_nogo:
        nogo.append(f"Wind speed {wind_kmh} km/h >= NO-GO limit ({max_wind_nogo} km/h)")
    elif wind_kmh >= max_wind_caution:
        caution.append(f"Wind speed {wind_kmh} km/h >= CAUTION limit ({max_wind_caution} km/h)")

    if rain_mm >= max_rain_nogo:
        nogo.append(f"Rainfall {rain_mm} mm >= NO-GO limit ({max_rain_nogo} mm)")
    elif rain_mm >= max_rain_caution:
        caution.append(f"Rainfall {rain_mm} mm >= CAUTION limit ({max_rain_caution} mm)")

    if temp_c < min_temp or temp_c > max_temp:
        caution.append(f"Temperature {temp_c}C outside safe range ({min_temp}C to {max_temp}C)")

    if age_minutes > max_age:
        caution.append(f"Weather observation is stale ({age_minutes:.1f} min > {max_age} min)")

    if nogo:
        return "NO-GO", nogo + caution
    if caution:
        return "CAUTION", caution
    return "GO", ["All weather thresholds within safe bounds"]
