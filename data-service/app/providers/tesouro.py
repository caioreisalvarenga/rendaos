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

# Official Tesouro Transparente CKAN CSV (same source used by tesourodireto-mcp/GetTDData)
CKAN_CSV_URL = (
    "https://www.tesourotransparente.gov.br/ckan/dataset/"
    "df56aa42-484a-4a59-8184-7676580c81e3/resource/"
    "796d2059-14e9-44e3-80c9-2d9e30b405c1/download/precotaxatesourodireto.csv"
)

TESOURO_BROKERS = [
    BrokerOffer(name="Tesouro Direto (oficial)", url="https://www.tesourodireto.com.br/"),
    BrokerOffer(name="XP", url="https://www.xpi.com.br/investimentos/renda-fixa/tesouro-direto/"),
    BrokerOffer(name="Rico", url="https://www.rico.com.vc/tesouro-direto/"),
    BrokerOffer(name="Clear", url="https://www.clear.com.br/tesouro-direto"),
    BrokerOffer(name="BTG Pactual", url="https://www.btgpactual.com/investimentos/renda-fixa/tesouro-direto"),
    BrokerOffer(name="Itaú", url="https://www.itau.com.br/investimentos-previdencia/tesouro-direto/"),
    BrokerOffer(name="Nubank", url="https://www.nubank.com.br/invest/tesouro-direto/"),
    BrokerOffer(name="Inter", url="https://inter.co/investimentos/tesouro-direto/"),
]


def _map_type(tipo_titulo: str, asset_code: str = "") -> ProductType:
    t = (tipo_titulo or "").lower()
    a = (asset_code or "").upper()
    if "selic" in t or a.startswith("LFT"):
        return ProductType.TESOURO_SELIC
    if "ipca" in t or "igp-m" in t or "igpm" in t or "renda+" in t or "educa+" in t or a.startswith("NTN-B") or a.startswith("NTN-C"):
        return ProductType.TESOURO_IPCA
    return ProductType.TESOURO_PREFIXADO


def _rate_info(product_type: ProductType, yield_bid: float) -> tuple[float, RateType]:
    rate = float(yield_bid)
    if rate > 1:
        rate = rate / 100.0
    if product_type == ProductType.TESOURO_IPCA:
        return rate, RateType.REAL
    return rate, RateType.NOMINAL


class TesouroDiretoProvider(ProductProvider):
    """Fetches official Tesouro Direto data.

    Primary source: tesourodireto-mcp (Tesouro Transparente CKAN), as required by spec.
    Fallback: direct CKAN CSV fetch.
    """

    def __init__(self, timeout: float = 30.0):
        self.timeout = timeout

    async def list_products(self) -> list[Product]:
        try:
            products = await asyncio.to_thread(self._from_mcp_sync)
            if products:
                logger.info("Loaded %d Tesouro products from tesourodireto-mcp", len(products))
                return products
        except Exception as e:
            logger.warning("tesourodireto-mcp failed, falling back to CKAN CSV: %s", e)

        try:
            products = await self._from_ckan_csv()
            if products:
                logger.info("Loaded %d Tesouro products from CKAN CSV fallback", len(products))
                return products
        except Exception as e:
            logger.exception("CKAN CSV fallback failed: %s", e)
        return []

    def _from_mcp_sync(self) -> list[Product]:
        from tesourodireto_mcp.data import load_dataset  # type: ignore

        ds = load_dataset()
        latest = ds.latest_ref_date
        if not latest:
            return []

        latest_rows = {}
        for row in ds.records:
            if row.ref_date != latest:
                continue
            prev = latest_rows.get(row.asset_code)
            if prev is None or row.matur_date >= prev.matur_date:
                latest_rows[row.asset_code] = row

        products: list[Product] = []
        for row in latest_rows.values():
            try:
                p = self._normalize_row(
                    tipo_titulo=row.tipo_titulo,
                    asset_code=row.asset_code,
                    yield_bid=row.yield_bid,
                    price_bid=row.price_bid,
                    matur_date=row.matur_date,
                )
                if p:
                    products.append(p)
            except Exception as e:
                logger.warning("Failed to normalize Tesouro MCP row %s: %s", getattr(row, "asset_code", "?"), e)
        return products

    async def _from_ckan_csv(self) -> list[Product]:
        async with httpx.AsyncClient(timeout=self.timeout, follow_redirects=True) as client:
            resp = await client.get(CKAN_CSV_URL, headers={"Accept": "text/csv,*/*"})
            resp.raise_for_status()
            content = resp.content
        return await asyncio.to_thread(self._parse_ckan_csv, content)

    def _parse_ckan_csv(self, content: bytes) -> list[Product]:
        import csv
        import io

        text = content.decode("utf-8-sig", errors="replace")
        reader = csv.DictReader(io.StringIO(text), delimiter=";")
        latest_date: date | None = None
        for raw in reader:
            ref = self._parse_br_date(raw.get("Data Base") or raw.get("data_base"))
            if not ref:
                continue
            if latest_date is None or ref > latest_date:
                latest_date = ref
        if not latest_date:
            return []

        rows_by_asset: dict[str, dict[str, Any]] = {}
        reader2 = csv.DictReader(io.StringIO(text), delimiter=";")
        for raw in reader2:
            ref = self._parse_br_date(raw.get("Data Base") or raw.get("data_base"))
            if ref != latest_date:
                continue
            tipo = (raw.get("Tipo Titulo") or raw.get("tipo_titulo") or "").strip()
            matur = self._parse_br_date(raw.get("Data Vencimento") or raw.get("data_vencimento"))
            yield_raw = raw.get("Taxa Compra Manha") or raw.get("taxa_compra_manha") or "0"
            price_raw = raw.get("PU Compra Manha") or raw.get("pu_compra_manha") or "0"
            yield_bid = self._parse_br_number(yield_raw)
            price_bid = self._parse_br_number(price_raw)
            if not tipo or matur is None or yield_bid is None:
                continue
            asset_code = self._make_asset_code(tipo, matur)
            rows_by_asset[asset_code] = {
                "tipo_titulo": tipo,
                "asset_code": asset_code,
                "yield_bid": yield_bid,
                "price_bid": price_bid,
                "matur_date": matur,
            }

        products: list[Product] = []
        for row in rows_by_asset.values():
            try:
                p = self._normalize_row(**row)
                if p:
                    products.append(p)
            except Exception as e:
                logger.warning("Failed to normalize Tesouro CSV row %s: %s", row.get("asset_code", "?"), e)
        return products

    def _normalize_row(self, *, tipo_titulo: str, asset_code: str, yield_bid: float, price_bid: float, matur_date: date) -> Product | None:
        ptype = _map_type(tipo_titulo, asset_code)
        annual_rate, rate_type = _rate_info(ptype, yield_bid)
        if annual_rate <= 0 and ptype != ProductType.TESOURO_SELIC:
            return None

        min_inv = float(price_bid) if price_bid and float(price_bid) > 0 else None
        if min_inv is not None:
            min_inv = round(min_inv * 0.01, 2) if min_inv * 0.01 >= 30 else round(min_inv, 2)

        name = self._friendly_name(tipo_titulo, matur_date)
        pid = f"tesouro-{asset_code.lower().replace(' ', '-')}"
        tax_rules = get_tax_rules()
        is_exempt = tax_rules.is_tax_exempt_type(ptype.value)

        return Product(
            id=pid,
            product_name=name,
            product_type=ptype,
            issuer="Tesouro Nacional",
            distributor="Tesouro Direto (via corretoras)",
            annual_rate=annual_rate,
            rate_type=rate_type,
            maturity_date=matur_date,
            minimum_investment=min_inv,
            has_fgc=False,
            is_tax_exempt=is_exempt,
            risk_label="Muito Baixo",
            invest_url="https://www.tesourodireto.com.br/titulos/precos-e-taxas.htm",
            brokers=list(TESOURO_BROKERS),
        )

    @staticmethod
    def _friendly_name(tipo_titulo: str, matur_date: date) -> str:
        year = matur_date.year
        name = tipo_titulo.strip()
        if str(year) in name:
            return name
        return f"{name} {year}"

    @staticmethod
    def _make_asset_code(tipo_titulo: str, matur_date: date) -> str:
        symbol_map = {
            "Tesouro Prefixado": "LTN",
            "Tesouro Selic": "LFT",
            "Tesouro IPCA+ com Juros Semestrais": "NTN-B",
            "Tesouro IPCA+": "NTN-B Principal",
            "Tesouro Prefixado com Juros Semestrais": "NTN-F",
            "Tesouro IGPM+ com Juros Semestrais": "NTN-C",
            "Tesouro Educa+": "NTN-B1",
            "Tesouro Renda+ Aposentadoria Extra": "NTN-B1",
        }
        sym = symbol_map.get(tipo_titulo.strip(), tipo_titulo.strip())
        ddmmyy = matur_date.strftime("%d%m%y")
        return f"{sym} {ddmmyy}"

    @staticmethod
    def _parse_br_date(raw: str | None) -> date | None:
        if not raw:
            return None
        raw = str(raw).strip()
        for fmt in ("%d/%m/%Y", "%Y-%m-%d"):
            try:
                return datetime.strptime(raw, fmt).date()
            except Exception:
                pass
        return None

    @staticmethod
    def _parse_br_number(raw: str | None) -> float | None:
        if raw is None:
            return None
        text = str(raw).strip()
        if not text:
            return None
        if "," in text:
            text = text.replace(".", "").replace(",", ".")
        try:
            return float(text)
        except Exception:
            return None
