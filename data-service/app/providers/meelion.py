from __future__ import annotations

import logging
import os
from datetime import date, datetime
from typing import Any

import httpx

from app.models import Product, ProductType, RateType
from app.providers.base import ProductProvider
from app.services.tax_rules import get_tax_rules

logger = logging.getLogger(__name__)

DEFAULT_MEELION_URL = "https://api.meelion.com/mcp"


def _parse_date(value: str | None):
    if not value:
        return None
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d", "%d/%m/%Y"):
        try:
            return datetime.strptime(str(value)[:19], fmt).date()
        except Exception:
            continue
    return None


def _map_type(raw: str | None) -> ProductType | None:
    if not raw:
        return None
    v = raw.strip().lower()
    mapping = {
        "cdb": ProductType.CDB,
        "lci": ProductType.LCI,
        "lca": ProductType.LCA,
    }
    return mapping.get(v)


def _bank_invest_url(distributor: str) -> str:
    d = distributor.lower()
    known = {
        "banco inter": "https://inter.co/investimentos/",
        "inter": "https://inter.co/investimentos/",
        "nubank": "https://nubank.com.br/investimentos/",
        "c6": "https://www.c6bank.com.br/",
        "c6 bank": "https://www.c6bank.com.br/",
        "btg": "https://www.btgpactual.com/investimentos",
        "btg pactual": "https://www.btgpactual.com/investimentos",
        "itau": "https://www.itau.com.br/investimentos/",
        "itaú": "https://www.itau.com.br/investimentos/",
        "bradesco": "https://banco.bradesco/investimentos/",
        "santander": "https://www.santander.com.br/investimentos",
    }
    for k, url in known.items():
        if k in d:
            return url
    return "https://www.meelion.com/"


class MeelionProvider(ProductProvider):
    """Fetches a sample of bank fixed-income products from Meelion MCP (max 5)."""

    def __init__(self, url: str | None = None, timeout: float = 20.0):
        self.url = url or os.getenv("MEELION_MCP_URL", DEFAULT_MEELION_URL)
        self.timeout = timeout

    async def list_products(self) -> list[Product]:
        try:
            items = await self._fetch_items()
        except Exception as e:
            logger.warning("Meelion MCP fetch failed: %s", e)
            items = []

        products: list[Product] = []
        for item in items[:5]:
            try:
                p = self._normalize(item)
                if p:
                    products.append(p)
            except Exception as e:
                logger.warning("Failed to normalize Meelion item: %s", e)

        if products:
            return products

        logger.warning("Using fallback sample bank products (Meelion unavailable)")
        return self._sample_products()

    def _sample_products(self) -> list[Product]:
        """Fallback sample when the public Meelion MCP endpoint is unavailable."""
        tax_rules = get_tax_rules()
        samples = [
            {
                "id": "meelion-cdb-banco-inter-100cdi-2027",
                "product_name": "CDB Banco Inter 100% CDI",
                "product_type": ProductType.CDB,
                "issuer": "Banco Inter",
                "distributor": "Banco Inter",
                "annual_rate": 1.00,
                "rate_type": RateType.PERCENT_CDI,
                "maturity_date": date(2027, 12, 1),
                "minimum_investment": 100.0,
                "has_fgc": True,
                "is_tax_exempt": tax_rules.is_tax_exempt_type("cdb"),
                "risk_label": "Baixo",
                "invest_url": "https://inter.co/investimentos/",
            },
            {
                "id": "meelion-cdb-c6-bank-110cdi-2028",
                "product_name": "CDB C6 Bank 110% CDI",
                "product_type": ProductType.CDB,
                "issuer": "C6 Bank",
                "distributor": "C6 Bank",
                "annual_rate": 1.10,
                "rate_type": RateType.PERCENT_CDI,
                "maturity_date": date(2028, 6, 1),
                "minimum_investment": 500.0,
                "has_fgc": True,
                "is_tax_exempt": tax_rules.is_tax_exempt_type("cdb"),
                "risk_label": "Baixo",
                "invest_url": "https://www.c6bank.com.br/",
            },
            {
                "id": "meelion-lci-btg-pactual-93cdi-2027",
                "product_name": "LCI BTG Pactual 93% CDI",
                "product_type": ProductType.LCI,
                "issuer": "BTG Pactual",
                "distributor": "BTG Pactual",
                "annual_rate": 0.93,
                "rate_type": RateType.PERCENT_CDI,
                "maturity_date": date(2027, 9, 1),
                "minimum_investment": 1000.0,
                "has_fgc": True,
                "is_tax_exempt": tax_rules.is_tax_exempt_type("lci"),
                "risk_label": "Baixo",
                "invest_url": "https://www.btgpactual.com/investimentos",
            },
            {
                "id": "meelion-lca-banco-bradesco-90cdi-2028",
                "product_name": "LCA Banco Bradesco 90% CDI",
                "product_type": ProductType.LCA,
                "issuer": "Banco Bradesco",
                "distributor": "Banco Bradesco",
                "annual_rate": 0.90,
                "rate_type": RateType.PERCENT_CDI,
                "maturity_date": date(2028, 3, 1),
                "minimum_investment": 1000.0,
                "has_fgc": True,
                "is_tax_exempt": tax_rules.is_tax_exempt_type("lca"),
                "risk_label": "Baixo",
                "invest_url": "https://banco.bradesco/investimentos/",
            },
            {
                "id": "meelion-cdb-nubank-102cdi-2027",
                "product_name": "CDB Nubank 102% CDI",
                "product_type": ProductType.CDB,
                "issuer": "Nubank",
                "distributor": "Nubank",
                "annual_rate": 1.02,
                "rate_type": RateType.PERCENT_CDI,
                "maturity_date": date(2027, 6, 1),
                "minimum_investment": 1.0,
                "has_fgc": True,
                "is_tax_exempt": tax_rules.is_tax_exempt_type("cdb"),
                "risk_label": "Baixo",
                "invest_url": "https://nubank.com.br/investimentos/",
            },
        ]
        return [Product(**s) for s in samples]

    async def _fetch_items(self) -> list[dict[str, Any]]:
        # Meelion MCP is described as a public MCP endpoint; use defensive request shapes.
        payloads = [
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_products", "arguments": {"limit": 5}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "search_products", "arguments": {"limit": 5}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "get_products", "arguments": {"limit": 5}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_fixed_income_products", "arguments": {"limit": 5}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "search_fixed_income", "arguments": {"limit": 5, "query": "CDB"}}},
            {"limit": 5},
        ]
        headers = {
            "Accept": "application/json, text/event-stream",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=self.timeout, follow_redirects=True) as client:
            for body in payloads:
                try:
                    resp = await client.post(self.url, json=body, headers=headers)
                    if resp.status_code >= 400:
                        logger.debug("Meelion POST %s returned %s", body.get("params", {}).get("name", "raw"), resp.status_code)
                        continue
                    items = self._extract_items_from_response(resp)
                    if items:
                        return items
                except Exception as e:
                    logger.debug("Meelion request failed: %s", e)
                    continue

            # Fallback: try GET with query params
            for params in ({"limit": 5}, {"type": "fixed_income", "limit": 5}):
                try:
                    resp = await client.get(self.url, params=params, headers={"Accept": "application/json"})
                    if resp.status_code >= 400:
                        continue
                    items = self._extract_items_from_response(resp)
                    if items:
                        return items
                except Exception:
                    continue
        return []

    def _extract_items_from_response(self, resp: httpx.Response) -> list[dict[str, Any]]:
        content_type = resp.headers.get("content-type", "")
        text = resp.text
        if "text/event-stream" in content_type or text.lstrip().startswith("event:") or text.lstrip().startswith("data:"):
            # Parse SSE: collect JSON from data lines
            for line in text.splitlines():
                line = line.strip()
                if not line.startswith("data:"):
                    continue
                payload_text = line[5:].strip()
                if not payload_text or payload_text == "[DONE]":
                    continue
                try:
                    import json
                    data = json.loads(payload_text)
                except Exception:
                    continue
                items = self._extract_items(data)
                if items:
                    return items
            return []
        try:
            data = resp.json()
        except Exception:
            return []
        return self._extract_items(data)

    def _extract_items(self, payload: Any) -> list[dict[str, Any]]:
        if isinstance(payload, list):
            return [x for x in payload if isinstance(x, dict)]
        if not isinstance(payload, dict):
            return []

        # Direct common keys at top level
        for key in ("products", "items", "data", "results", "fixed_income_products"):
            val = payload.get(key)
            if isinstance(val, list) and any(isinstance(x, dict) for x in val):
                return [x for x in val if isinstance(x, dict)]

        # MCP tool result shape
        result = payload.get("result")
        if isinstance(result, list):
            dicts = [x for x in result if isinstance(x, dict)]
            if dicts:
                return dicts
        if isinstance(result, dict):
            # structuredContent (newer MCP)
            sc = result.get("structuredContent")
            if isinstance(sc, dict):
                items = self._extract_items(sc)
                if items:
                    return items
            if isinstance(sc, list):
                dicts = [x for x in sc if isinstance(x, dict)]
                if dicts:
                    return dicts

            for key in ("products", "items", "data", "results", "fixed_income_products"):
                val = result.get(key)
                if isinstance(val, list) and any(isinstance(x, dict) for x in val):
                    return [x for x in val if isinstance(x, dict)]

            content = result.get("content")
            if isinstance(content, list):
                for c in content:
                    if not isinstance(c, dict):
                        continue
                    # text content
                    if isinstance(c.get("text"), str):
                        import json
                        try:
                            parsed = json.loads(c["text"])
                            items = self._extract_items(parsed)
                            if items:
                                return items
                        except Exception:
                            pass
                    # object/json content
                    if isinstance(c.get("data"), (dict, list)):
                        items = self._extract_items(c["data"])
                        if items:
                            return items
                    if isinstance(c.get("json"), (dict, list)):
                        items = self._extract_items(c["json"])
                        if items:
                            return items

        return []

    def _normalize(self, item: dict[str, Any]) -> Product | None:
        raw_type = item.get("product_type") or item.get("type") or item.get("category")
        ptype = _map_type(str(raw_type)) if raw_type else None
        if ptype is None:
            # Try infer from name
            name_hint = str(item.get("product_name") or item.get("name") or "").lower()
            for k in ("cdb", "lci", "lca"):
                if k in name_hint:
                    ptype = _map_type(k)
                    break
        if ptype is None:
            return None

        distributor = str(item.get("distributor") or item.get("issuer") or item.get("bank") or "Banco")
        issuer = str(item.get("issuer") or distributor)
        name = str(item.get("product_name") or item.get("name") or f"{ptype.value.upper()} {issuer}")

        rate_raw = item.get("annual_rate")
        if rate_raw is None:
            # Meelion may return rate as percent of CDI, e.g. 110
            cdi_pct = item.get("cdi_percent") or item.get("rate") or item.get("percent_cdi")
            if cdi_pct is not None:
                try:
                    rate_raw = float(cdi_pct) / 100.0  # 110 -> 1.10 meaning 110% CDI
                except Exception:
                    rate_raw = None
        if rate_raw is None:
            return None
        try:
            annual_rate = float(rate_raw)
        except Exception:
            return None

        # Normalize: if > 3 assume it's percent (e.g. 110 for 110% CDI) - but we already divided above.
        # For percent_cdi, annual_rate should be like 1.10 (110% of CDI)
        rate_type_raw = str(item.get("rate_type") or "percent_cdi").lower()
        if "cdi" in rate_type_raw or annual_rate > 0.5 and ptype in {ProductType.CDB, ProductType.LCI, ProductType.LCA} and annual_rate <= 3:
            rate_type = RateType.PERCENT_CDI
            if annual_rate > 3:  # e.g. 110
                annual_rate = annual_rate / 100.0
        elif "real" in rate_type_raw or "ipca" in rate_type_raw:
            rate_type = RateType.REAL
            annual_rate = annual_rate / 100 if annual_rate > 1 else annual_rate
        else:
            rate_type = RateType.NOMINAL
            annual_rate = annual_rate / 100 if annual_rate > 1 else annual_rate

        maturity = _parse_date(item.get("maturity_date") or item.get("maturity"))
        min_inv = item.get("minimum_investment") or item.get("minimum") or item.get("min_investment")
        try:
            min_inv = float(min_inv) if min_inv is not None else None
        except Exception:
            min_inv = None

        tax_rules = get_tax_rules()
        is_exempt = tax_rules.is_tax_exempt_type(ptype.value)
        has_fgc = bool(item.get("has_fgc", True))
        risk_label = "Baixo" if has_fgc else "Médio"

        pid = item.get("id") or f"meelion-{ptype.value}-{issuer}-{name}"
        pid = str(pid).lower().replace(" ", "-")[:80]

        return Product(
            id=pid,
            product_name=name,
            product_type=ptype,
            issuer=issuer,
            distributor=distributor,
            annual_rate=annual_rate,
            rate_type=rate_type,
            maturity_date=maturity,
            minimum_investment=min_inv,
            has_fgc=has_fgc,
            is_tax_exempt=is_exempt,
            risk_label=risk_label,  # type: ignore[arg-type]
            invest_url=str(item.get("invest_url") or _bank_invest_url(distributor)),
        )
