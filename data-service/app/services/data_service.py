from __future__ import annotations

import logging
import os

from app.cache import TTLCache
from app.models import Product
from app.providers.base import ProductProvider
from app.services.simulator import SimulatorService
from app.services.tax_rules import get_tax_rules

logger = logging.getLogger(__name__)


class FinancialDataService:
    """Aggregates product providers and caches their results (DIP via provider interfaces)."""

    def __init__(self, providers: list[ProductProvider]):
        self.providers = providers
        self._tesouro_cache = TTLCache[list[Product]](
            ttl_seconds=int(os.getenv("CACHE_TESOURO_TTL_SECONDS", "3600"))
        )
        self._bank_cache = TTLCache[list[Product]](
            ttl_seconds=int(os.getenv("CACHE_MEELION_TTL_SECONDS", "1800"))
        )

    async def list_products(self) -> list[Product]:
        tesouro = self._tesouro_cache.get()
        bank = self._bank_cache.get()

        if tesouro is None or bank is None:
            tesouro_provider = next((p for p in self.providers if p.__class__.__name__ == "TesouroDiretoProvider"), None)
            bank_provider = next((p for p in self.providers if p.__class__.__name__ == "MeelionProvider"), None)

            if tesouro is None and tesouro_provider:
                try:
                    tesouro = await tesouro_provider.list_products()
                    if tesouro:
                        self._tesouro_cache.set(tesouro)
                except Exception as e:
                    logger.exception("Failed to fetch Tesouro products: %s", e)
                    tesouro = []
            if bank is None and bank_provider:
                try:
                    bank = await bank_provider.list_products()
                    if bank:
                        self._bank_cache.set(bank)
                    else:
                        logger.warning("Meelion returned 0 products; not caching empty result")
                except Exception as e:
                    logger.exception("Failed to fetch Meelion products: %s", e)
                    bank = []

        tesouro = tesouro or []
        bank = bank or []
        products = [*tesouro, *bank]
        return self._rank(products)

    def _rank(self, products: list[Product]) -> list[Product]:
        # compute net metrics for a standard R$ 10k investment until maturity (or 12m fallback)
        sim = SimulatorService(get_tax_rules())
        ranked: list[Product] = []
        for p in products:
            try:
                months = max(1, self._months_until(p.maturity_date) or 12)
                r = sim.simulate(p, amount=10000.0, months=months)
                net_annual = ((r.net_value / 10000.0) ** (12 / months) - 1) if months > 0 else 0.0
                # score: net annualized, slight bonus for shorter horizon and for FGC/gov protection
                term_penalty = max(0, (months - 12)) * 0.00015
                safety_bonus = 0.001 if (p.has_fgc or str(p.product_type).startswith("tesouro_")) else 0.0
                score = net_annual - term_penalty + safety_bonus
                p.net_annual_rate = round(net_annual, 6)
                p.net_profit_10000 = round(r.net_profit, 2)
                p.net_total_10000 = round(r.net_value, 2)
                p.months_to_maturity = months
                p.opportunity_score = round(score, 6)
            except Exception as e:
                logger.warning("Failed to rank product %s: %s", p.id, e)
            ranked.append(p)
        ranked.sort(key=lambda x: (x.opportunity_score or -1), reverse=True)
        return ranked

    @staticmethod
    def _months_until(maturity_date):
        if not maturity_date:
            return None
        from datetime import date
        today = date.today()
        months = (maturity_date.year - today.year) * 12 + (maturity_date.month - today.month)
        return max(1, months)

    async def get_product(self, product_id: str) -> Product | None:
        products = await self.list_products()
        for p in products:
            if p.id == product_id:
                return p
        return None
