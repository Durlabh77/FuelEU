# FuelEU Maritime Compliance Assignment

## Overview
This project implements a minimal FuelEU Maritime compliance module with:
- `frontend`: React + TypeScript + TailwindCSS dashboard
- `backend`: Node.js + TypeScript APIs with hexagonal architecture
- Compliance features: routes, baseline comparison, banking (Article 20), and pooling (Article 21)

## Architecture Summary

### Backend
```
backend/src
  core/
    domain/
    application/
    ports/
  adapters/
    inbound/http/
    outbound/{memory,postgres}/
  infrastructure/
    db/
    server/
```

### Frontend
```
frontend/src
  core/
    domain/
  adapters/
    ui/
    infrastructure/api/
```

Core layers are framework-agnostic. Adapters hold HTTP handlers, API clients, and UI components.

## Setup and Run

### 1) Backend
```bash
cd backend
npm install
npm run dev
```
Backend runs on `http://localhost:4000`.

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## Tests

### Backend tests
```bash
cd backend
npm test
```

Includes:
- Unit: comparison, CB computation, bank/apply logic, pool creation
- Integration: `/routes`, `/routes/comparison`, banking error case

## Database (PostgreSQL)
SQL scripts are included:
- `backend/src/infrastructure/db/schema.sql`
- `backend/src/infrastructure/db/seed.sql`

Current runtime uses in-memory adapters for quick assignment execution. A PostgreSQL adapter boundary is defined in `backend/src/adapters/outbound/postgres/postgresRepositories.ts`.

## API Samples

### GET routes
```http
GET /routes
```

Response (shortened):
```json
[
  {
    "routeId": "R001",
    "shipId": "S001",
    "vesselType": "Container",
    "fuelType": "HFO",
    "year": 2024,
    "ghgIntensity": 91,
    "isBaseline": true
  }
]
```

### POST bank surplus
```http
POST /banking/bank
Content-Type: application/json

{
  "shipId": "S004",
  "year": 2025,
  "amount": 1000
}
```

Response:
```json
{
  "cb_before": 27440000,
  "applied": 1000,
  "cb_after": 27439000
}
```

### POST pool
```http
POST /pools
Content-Type: application/json

{
  "members": [
    { "shipId": "S001", "adjustedCb": -1200 },
    { "shipId": "S004", "adjustedCb": 2000 },
    { "shipId": "S005", "adjustedCb": 500 }
  ]
}
```

Response:
```json
{
  "poolSum": 1300,
  "members": [
    { "shipId": "S004", "cbBefore": 2000, "cbAfter": 800 },
    { "shipId": "S005", "cbBefore": 500, "cbAfter": 500 },
    { "shipId": "S001", "cbBefore": -1200, "cbAfter": 0 }
  ]
}
```
