FROM python:3.12-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir --no-deps tesourodireto-mcp==0.1.0

COPY app ./app
COPY tax_rules_2026.json ./tax_rules_2026.json

ENV PYTHONUNBUFFERED=1
ENV TAX_RULES_PATH=/app/tax_rules_2026.json

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
