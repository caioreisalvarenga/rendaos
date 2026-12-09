from __future__ import annotations

from datetime import date
from enum import Enum
from typing import Literal, Optional

from pydantic import BaseModel, Field


class ProductType(str, Enum):
    TESOURO_IPCA = "tesouro_ipca"
    TESOURO_PREFIXADO = "tesouro_prefixado"
    TESOURO_SELIC = "tesouro_selic"
    CDB = "cdb"
    LCI = "lci"
    LCA = "lca"


class RateType(str, Enum):
    REAL = "real"
    NOMINAL = "nominal"
    PERCENT_CDI = "percent_cdi"


class BrokerOffer(BaseModel):
    name: str
    url: str


class Product(BaseModel):
    id: str
    product_name: str
    product_type: ProductType
    issuer: str
    distributor: str
    annual_rate: float = Field(..., description="Decimal rate, e.g. 0.065 for 6.5%")
    rate_type: RateType
    maturity_date: Optional[date] = None
    minimum_investment: Optional[float] = None
    has_fgc: bool = False
    is_tax_exempt: bool = False
    risk_label: Literal["Muito Baixo", "Baixo", "Médio", "Alto"]
    invest_url: str
    brokers: list[BrokerOffer] = Field(default_factory=list)
    net_annual_rate: Optional[float] = None
    net_profit_10000: Optional[float] = None
    net_total_10000: Optional[float] = None
    months_to_maturity: Optional[int] = None
    opportunity_score: Optional[float] = None


class SimulateRequest(BaseModel):
    product_id: str
    amount: float = Field(..., gt=0)
    months: int = Field(..., gt=0)


class SimulateResponse(BaseModel):
    product_id: str
    product_name: str
    amount: float
    months: int
    gross_value: float
    gross_profit: float
    ir_rate: float
    ir_amount: float
    b3_fee: float
    net_value: float
    net_profit: float
    is_tax_exempt: bool
    alerts: list[str] = Field(default_factory=list)
    breakdown: dict
