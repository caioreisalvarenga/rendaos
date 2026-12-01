from __future__ import annotations

from abc import ABC, abstractmethod

from app.models import Product


class ProductProvider(ABC):
    """Interface for product data sources (DIP/LSP)."""

    @abstractmethod
    async def list_products(self) -> list[Product]:
        raise NotImplementedError
