from __future__ import annotations

import os
from dataclasses import dataclass

from app.models import Product, ProductType, RateType, SimulateResponse
from app.services.tax_rules import TaxRules


@dataclass
class SimulationResult:
    response: SimulateResponse


class SimulatorService:
    """Calculates fixed-income simulation with IR and B3 custody rules."""

    def __init__(self, tax_rules: TaxRules):
        self.tax_rules = tax_rules
        self.cdi_annual_rate = float(os.getenv("CDI_ANNUAL_RATE", "0.1415"))

    def simulate(self, product: Product, amount: float, months: int) -> SimulateResponse:
        days = int(months * 30.4167)
        alerts: list[str] = []

        if days < self.tax_rules.iof_applies_until_days():
            alerts.append(
                "Prazo inferior a 30 dias: IOF regressivo pode incidir sobre o rendimento. "
                "Este simulador assume prazos >= 30 dias para o cálculo principal."
            )

        annual_rate = self._effective_annual_rate(product)
        monthly_rate = (1 + annual_rate) ** (1 / 12) - 1
        gross_value = amount * ((1 + monthly_rate) ** months)
        gross_profit = gross_value - amount

        is_exempt = bool(product.is_tax_exempt or self.tax_rules.is_tax_exempt_type(product.product_type.value))
        ir_rate = 0.0 if is_exempt else self.tax_rules.get_ir_rate(days)
        ir_amount = 0.0 if is_exempt else gross_profit * ir_rate

        b3_fee = self._calculate_b3_fee(product, amount, months)
        net_profit = gross_profit - ir_amount - b3_fee
        net_value = amount + net_profit

        breakdown = {
            "effective_annual_rate": annual_rate,
            "monthly_rate": monthly_rate,
            "days_approx": days,
            "cdi_annual_rate_used": self.cdi_annual_rate if product.rate_type == RateType.PERCENT_CDI else None,
            "b3_annual_rate": self.tax_rules.b3_annual_rate() if self._is_tesouro(product) else 0.0,
        }

        return SimulateResponse(
            product_id=product.id,
            product_name=product.product_name,
            amount=round(amount, 2),
            months=months,
            gross_value=round(gross_value, 2),
            gross_profit=round(gross_profit, 2),
            ir_rate=ir_rate,
            ir_amount=round(ir_amount, 2),
            b3_fee=round(b3_fee, 2),
            net_value=round(net_value, 2),
            net_profit=round(net_profit, 2),
            is_tax_exempt=is_exempt,
            alerts=alerts,
            breakdown=breakdown,
        )

    def _effective_annual_rate(self, product: Product) -> float:
        rate = product.annual_rate
        if product.rate_type == RateType.PERCENT_CDI:
            return self.cdi_annual_rate * rate
        # REAL (IPCA+) and NOMINAL/PREFIXADO/SELIC: use provided annual rate as decimal
        return rate

    def _is_tesouro(self, product: Product) -> bool:
        return product.product_type in {
            ProductType.TESOURO_IPCA,
            ProductType.TESOURO_PREFIXADO,
            ProductType.TESOURO_SELIC,
        }

    def _calculate_b3_fee(self, product: Product, amount: float, months: int) -> float:
        if not self._is_tesouro(product):
            return 0.0
        annual_fee = self.tax_rules.b3_annual_rate()
        period_years = months / 12

        if product.product_type == ProductType.TESOURO_SELIC:
            exemption = self.tax_rules.selic_exemption_limit()
            chargeable = max(0.0, amount - exemption)
            return chargeable * annual_fee * period_years

        return amount * annual_fee * period_years
