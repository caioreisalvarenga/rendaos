# RendaOS - Simulador de Renda Fixa

Aplicação full-stack para consulta, comparação e simulação de investimentos em renda fixa brasileira (Tesouro Direto + amostra de produtos bancários), com autenticação JWT e recuperação de senha por OTP.

## Stack

- **Frontend:** React + Vite
- **Auth/API Gateway:** Node.js + Express
- **Dados financeiros:** Python + FastAPI
- **Infra:** Docker + Docker Compose

## Estrutura

```text
.
├── frontend/          # React (Vite)
├── auth-service/      # Node.js (auth + proxy)
├── data-service/      # Python FastAPI (dados + simulação)
├── keys/              # Chaves RSA (geradas no setup)
├── docker-compose.yml
└── data-service/tax_rules_2026.json
```

## Setup rápido (local)

### 1) Gerar chaves RSA

```bash
node auth-service/scripts/generate-keys.js
```

As chaves são gravadas em `keys/private.pem` e `keys/public.pem`.

### 2) Data service (Python)

```bash
cd data-service
python -m venv .venv
.venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 3) Auth service (Node)

```bash
cd auth-service
npm install
npm run dev
```

Variáveis úteis (ou `.env`): `PYTHON_SERVICE_URL`, `FRONTEND_URL`, `JWT_PRIVATE_KEY_PATH`, `JWT_PUBLIC_KEY_PATH`, `SMTP_*`.

### 4) Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`  
Auth API: `http://localhost:5001`  
Python API: `http://localhost:8000`

## Docker Compose

```bash
docker compose up --build
```

Antes de subir, gere as chaves RSA em `keys/` e configure SMTP (Mailtrap recomendado em dev) no `docker-compose.yml` ou variáveis de ambiente.

## Endpoints principais (Auth Service)

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /api/products` (protegido por JWT cookie HttpOnly)
- `POST /api/simulate` (protegido por JWT cookie HttpOnly)

## Regras tributárias

Parâmetros em `data-service/tax_rules_2026.json` (não hardcoded): IR regressivo, isenções, taxa B3, IOF e notas FGC 2026. Revisar trimestralmente ou quando houver mudança regulatória.

## Observações

- **Tesouro Direto:** integração via `tesourodireto-mcp` com fallback para endpoint público oficial do Tesouro Direto para robustez.
- **Meelion:** amostra limitada a 5 produtos bancários no modo público. A UI exibe aviso quando produtos bancários estão presentes.
- **OTP em dev:** se SMTP não estiver configurado, o auth-service loga o OTP no console para testes locais.
