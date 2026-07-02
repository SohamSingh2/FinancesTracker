# Personal Finance + Investment Analyzer

A production-ready portfolio project for tracking spending, forecasting category-level expenses with machine learning, and generating concise AI insights with Ollama.

## Features

- JWT signup/login with user-isolated data.
- Transaction CRUD for amount, category, merchant, and date.
- Dashboard with spending summary, category breakdown, recent activity, and forecast insights.
- Python FastAPI ML service that trains a Linear Regression model on daily category spending.
- Express API orchestration for MongoDB, ML forecasting, and Ollama insight generation.
- Clean deployment-ready structure for Vercel, Render, MongoDB Atlas, and containerized ML service.

## V1

- Authenticated transaction tracking.
- Category/date filters.
- Dashboard analytics.
- Category forecast panel.

## V2 Ideas

- Plaid import.
- Budgets and alerts.
- Investment portfolio tracking.
- Recurring transaction detection.
- Multi-model forecast comparison.

## Tech Stack

- Frontend: React, Vite, Recharts
- Backend: Node.js, Express, Mongoose, JWT
- Database: MongoDB or MongoDB Atlas
- ML Service: Python, FastAPI, scikit-learn
- AI Insights: Ollama local LLM

## Architecture

```mermaid
flowchart LR
  U["User"] --> F["React Frontend"]
  F --> B["Express Backend API"]
  B --> M["MongoDB Atlas"]
  B --> ML["FastAPI ML Service"]
  B --> O["Ollama Local LLM"]
  ML --> B
  O --> B
  B --> F
```

See [docs/architecture.md](docs/architecture.md) for details.

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   npm install --workspaces
   python -m venv ml-service/.venv
   ml-service/.venv/Scripts/pip install -r ml-service/requirements.txt
   ```

2. Copy environment files:

   ```bash
   copy .env.example backend\.env
   copy .env.example frontend\.env
   ```

3. Start MongoDB locally or run:

   ```bash
   docker compose up mongo
   ```

4. Start Ollama:

   ```bash
   ollama pull llama3
   ollama serve
   ```

5. Start the ML service:

   ```bash
   cd ml-service
   .venv/Scripts/uvicorn main:app --reload --port 8000
   ```

6. Start the app:

   ```bash
   npm run dev
   ```

Frontend: `http://localhost:5173`  
Backend: `http://localhost:5000/api`  
ML service: `http://localhost:8000/docs`

## Deployment

- Frontend: deploy `/frontend` to Vercel with `VITE_API_URL` pointing to the backend.
- Backend: deploy `/backend` to Render with `MONGO_URI`, `JWT_SECRET`, `ML_SERVICE_URL`, `OLLAMA_URL`, and `OLLAMA_MODEL`.
- Database: create a MongoDB Atlas cluster and use its connection string as `MONGO_URI`.
- ML service: deploy `/ml-service` as a Docker web service, or run it beside the backend.
- Ollama: run locally for demos, or point `OLLAMA_URL` to a reachable Ollama host.

## Screenshots / Demo

Add production screenshots to `docs/screenshots/` after deployment. Suggested captures:

- Auth screen
- Dashboard
- Transaction history
- Forecast and AI insights panel

Record a short GIF or video showing signup, adding transactions, filtering, and generating a forecast.

## GitHub

This repository is structured for a clean first commit:

```bash
git add .
git commit -m "Build finance analyzer MVP"
git remote add origin <your-github-repo-url>
git push -u origin main
```
