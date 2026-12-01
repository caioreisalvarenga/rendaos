from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.models import Product, SimulateRequest, SimulateResponse
from app.providers.meelion import MeelionProvider
from app.providers.tesouro import TesouroDiretoProvider
from app.services.data_service import FinancialDataService
from app.services.simulator import SimulatorService
from app.services.tax_rules import get_tax_rules

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
logger = logging.getLogger(__name__)

data_service: FinancialDataService | None = None
simulator_service: SimulatorService | None = None


@asynccontextmanager
async def lifespan(_: FastAPI):
    global data_service, simulator_service
    tax_rules = get_tax_rules()
    data_service = FinancialDataService(
        providers=[TesouroDiretoProvider(), MeelionProvider()]
    )
    simulator_service = SimulatorService(tax_rules=tax_rules)
    logger.info("Data service initialized. Tax rules version=%s", tax_rules.raw.get("version"))
    yield


app = FastAPI(title="RendaOS Data Service", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/products", response_model=list[Product])
async def list_products():
    assert data_service is not None
    products = await data_service.list_products()
    return products


@app.post("/simulate", response_model=SimulateResponse)
async def simulate(req: SimulateRequest):
    assert data_service is not None and simulator_service is not None
    product = await data_service.get_product(req.product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Produto não encontrado")
    return simulator_service.simulate(product, amount=req.amount, months=req.months)
