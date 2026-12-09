from __future__ import annotations

import logging
import os
from datetime import date, datetime
from typing import Any

import httpx

from app.models import BrokerOffer, Product, ProductType, RateType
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
    mapping = {"cdb": ProductType.CDB, "lci": ProductType.LCI, "lca": ProductType.LCA}
    return mapping.get(v)


def _bank_broker(distributor: str) -> list[BrokerOffer]:
    d = (distributor or "").strip()
    dl = d.lower()
    known = {
        "banco inter": ("Banco Inter", "https://inter.co/investimentos/"),
        "inter": ("Banco Inter", "https://inter.co/investimentos/"),
        "nubank": ("Nubank", "https://www.nubank.com.br/invest/"),
        "c6": ("C6 Bank", "https://www.c6bank.com.br/investimentos"),
        "c6 bank": ("C6 Bank", "https://www.c6bank.com.br/investimentos"),
        "btg": ("BTG Pactual", "https://www.btgpactual.com/investimentos/renda-fixa"),
        "btg pactual": ("BTG Pactual", "https://www.btgpactual.com/investimentos/renda-fixa"),
        "itau": ("Itaú", "https://www.itau.com.br/investimentos-previdencia/renda-fixa/"),
        "itaú": ("Itaú", "https://www.itau.com.br/investimentos-previdencia/renda-fixa/"),
        "bradesco": ("Bradesco", "https://banco.bradesco/investimentos/"),
        "santander": ("Santander", "https://www.santander.com.br/investimentos/renda-fixa"),
        "xp": ("XP Investimentos", "https://www.xpi.com.br/investimentos/renda-fixa/"),
        "rico": ("Rico", "https://www.rico.com.vc/renda-fixa/"),
        "safra": ("Banco Safra", "https://www.safra.com.br/investimentos/renda-fixa.htm"),
        "sofisa": ("Banco Sofisa", "https://www.sofisadireto.com.br/investimentos/"),
        "original": ("Banco Original", "https://www.original.com.br/investimentos/"),
        "abc": ("Banco ABC", "https://www.abcbrasil.com.br/investimentos/"),
        "daycoval": ("Banco Daycoval", "https://www.daycoval.com.br/investimentos/"),
        "modal": ("Modal", "https://www.modal.com.br/investimentos/"),
        "pagbank": ("PagBank", "https://pagbank.com.br/investimentos"),
    }
    for k, (name, url) in known.items():
        if k in dl:
            return [BrokerOffer(name=name, url=url)]
    if d:
        return [BrokerOffer(name=d, url="https://www.meelion.com/")]
    return [BrokerOffer(name="Meelion (marketplace)", url="https://www.meelion.com/")]


class MeelionProvider(ProductProvider):
    """Fetches bank fixed-income products (CDB/LCI/LCA)."""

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
        for item in items[:8]:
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
        tax_rules = get_tax_rules()
        samples = [
            {"id": "meelion-cdb-banco-master-130cdi-2027", "product_name": "CDB Banco Master 130% CDI", "product_type": ProductType.CDB, "issuer": "Banco Master", "distributor": "Banco Master", "annual_rate": 1.30, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2027, 6, 1), "minimum_investment": 1000.0, "has_fgc": True, "is_tax_exempt": False, "risk_label": "Baixo", "invest_url": "https://www.meelion.com/"},
            {"id": "meelion-cdb-c6-bank-120cdi-2027", "product_name": "CDB C6 Bank 120% CDI", "product_type": ProductType.CDB, "issuer": "C6 Bank", "distributor": "C6 Bank", "annual_rate": 1.20, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2027, 12, 1), "minimum_investment": 100.0, "has_fgc": True, "is_tax_exempt": False, "risk_label": "Baixo", "invest_url": "https://www.c6bank.com.br/investimentos"},
            {"id": "meelion-cdb-banco-inter-115cdi-2027", "product_name": "CDB Banco Inter 115% CDI", "product_type": ProductType.CDB, "issuer": "Banco Inter", "distributor": "Banco Inter", "annual_rate": 1.15, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2027, 9, 1), "minimum_investment": 100.0, "has_fgc": True, "is_tax_exempt": False, "risk_label": "Baixo", "invest_url": "https://inter.co/investimentos/"},
            {"id": "meelion-cdb-nubank-110cdi-2027", "product_name": "CDB Nubank 110% CDI", "product_type": ProductType.CDB, "issuer": "Nubank", "distributor": "Nubank", "annual_rate": 1.10, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2027, 6, 1), "minimum_investment": 1.0, "has_fgc": True, "is_tax_exempt": False, "risk_label": "Baixo", "invest_url": "https://www.nubank.com.br/invest/"},
            {"id": "meelion-lci-btg-pactual-93cdi-2027", "product_name": "LCI BTG Pactual 93% CDI", "product_type": ProductType.LCI, "issuer": "BTG Pactual", "distributor": "BTG Pactual", "annual_rate": 0.93, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2027, 9, 1), "minimum_investment": 1000.0, "has_fgc": True, "is_tax_exempt": True, "risk_label": "Baixo", "invest_url": "https://www.btgpactual.com/investimentos/renda-fixa"},
            {"id": "meelion-lca-banco-bradesco-90cdi-2028", "product_name": "LCA Banco Bradesco 90% CDI", "product_type": ProductType.LCA, "issuer": "Banco Bradesco", "distributor": "Banco Bradesco", "annual_rate": 0.90, "rate_type": RateType.PERCENT_CDI, "maturity_date": date(2028, 3, 1), "minimum_investment": 1000.0, "has_fgc": True, "is_tax_exempt": True, "risk_label": "Baixo", "invest_url": "https://banco.bradesco/investimentos/"},
        ]
        out = []
        for s in samples:
            s["is_tax_exempt"] = tax_rules.is_tax_exempt_type(s["product_type"].value)
            s["brokers"] = _bank_broker(s["distributor"])
            out.append(Product(**s))
        return out

    async def _fetch_items(self) -> list[dict[str, Any]]:
        payloads = [
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_products", "arguments": {"limit": 8}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "search_products", "arguments": {"limit": 8}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "get_products", "arguments": {"limit": 8}}},
            {"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "list_fixed_income_products", "arguments": {"limit": 8}}},
            {"limit": 8},
        ]
        headers = {"Accept": "application/json, text/event-stream", "Content-Type": "application/json"}
        async with httpx.AsyncClient(timeout=self.timeout, follow_redirects=True) as client:
            for body in payloads:
                try:
                    resp = await client.post(self.url, json=body, headers=headers)
                    if resp.status_code >= 400:
                        continue
                    items = self._extract_items_from_response(resp)
                    if items:
                        return items
                except Exception:
                    continue
            for params in ({"limit": 8}, {"type": "fixed_income", "limit": 8}):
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
        for key in ("products", "items", "data", "results", "fixed_income_products"):
            val = payload.get(key)
            if isinstance(val, list) and any(isinstance(x, dict) for x in val):
                return [x for x in val if isinstance(x, dict)]
        result = payload.get("result")
        if isinstance(result, list):
            dicts = [x for x in result if isinstance(x, dict)]
            if dicts:
                return dicts
        if isinstance(result, dict):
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
                    if isinstance(c.get("text"), str):
                        import json
                        try:
                            parsed = json.loads(c["text"])
                            items = self._extract_items(parsed)
                            if items:
                                return items
                        except Exception:
                            pass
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
            cdi_pct = item.get("cdi_percent") or item.get("rate") or item.get("percent_cdi")
            if cdi_pct is not None:
                try:
                    rate_raw = float(cdi_pct) / 100.0
                except Exception:
                    rate_raw = None
        if rate_raw is None:
            return None
        try:
            annual_rate = float(rate_raw)
        except Exception:
            return None

        rate_type_raw = str(item.get("rate_type") or "percent_cdi").lower()
        if "cdi" in rate_type_raw or (annual_rate > 0.5 and ptype in {ProductType.CDB, ProductType.LCI, ProductType.LCA} and annual_rate <= 3):
            rate_type = RateType.PERCENT_CDI
            if annual_rate > 3:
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
            invest_url=str(item.get("invest_url") or (_bank_broker(distributor)[0].url)),
            brokers=_bank_broker(distributor),
        )
