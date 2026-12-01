from __future__ import annotations

import logging
import os

from app.cache import TTLCache
from app.models import Product
from app.providers.base import ProductProvider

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
            # Identify providers by class name to keep DIP simple without extra tags.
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
        return [*tesouro, *bank]

    async def get_product(self, product_id: str) -> Product | None:
        products = await self.list_products()
        for p in products:
            if p.id == product_id:
                return p
        return None
