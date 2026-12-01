from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path
from typing import Any


class TaxRules:
    """Loads tax parameters from JSON. Never hardcode tax rates in business logic."""

    def __init__(self, rules: dict[str, Any]):
        self._rules = rules

    @classmethod
    def load(cls, path: str | None = None) -> "TaxRules":
        rules_path = Path(path or os.getenv("TAX_RULES_PATH", "tax_rules_2026.json"))
        with rules_path.open("r", encoding="utf-8") as f:
            return cls(json.load(f))

    @property
    def raw(self) -> dict[str, Any]:
        return self._rules

    def get_ir_rate(self, days: int) -> float:
        for bracket in self._rules["ir_regressive"]:
            max_days = bracket["max_days"]
            if max_days is None or days <= max_days:
                return float(bracket["rate"])
        return 0.15

    def is_tax_exempt_type(self, product_type: str) -> bool:
        exempt = set(self._rules.get("tax_exempt_types", []))
        return product_type.lower() in exempt

    def b3_annual_rate(self) -> float:
        return float(self._rules["b3_custody"]["annual_rate"])

    def selic_exemption_limit(self) -> float:
        return float(self._rules["b3_custody"]["selic_exemption_cpf_limit"])

    def iof_applies_until_days(self) -> int:
        return int(self._rules["iof"]["applies_until_days"])


@lru_cache(maxsize=1)
def get_tax_rules() -> TaxRules:
    return TaxRules.load()
