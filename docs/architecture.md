# Architecture

## System Overview

The app is split into four deployable concerns:

- React frontend for user workflows and visualization.
- Express API for authentication, transaction access, forecast orchestration, and AI integration.
- MongoDB for user and transaction persistence.
- FastAPI ML service for category-based spending forecasts.
- Ollama for local LLM insight generation.

```mermaid
sequenceDiagram
  participant User
  participant Frontend as React Frontend
  participant API as Express API
  participant DB as MongoDB
  participant ML as FastAPI ML
  participant AI as Ollama

  User->>Frontend: Select category and request forecast
  Frontend->>API: POST /api/forecast with JWT
  API->>DB: Find user transactions by category
  DB-->>API: Transactions
  API->>ML: POST /forecast
  ML-->>API: Prediction, average, trend
  API->>AI: POST /api/generate
  AI-->>API: Bullet insights
  API-->>Frontend: Forecast response
  Frontend-->>User: Forecast + AI insight panel
```

## Data Isolation

Every protected backend route uses the JWT subject to load the authenticated user. Transaction queries always include `req.user._id`, so one user cannot access another user's financial records by changing request parameters.

## Forecasting Flow

1. The frontend posts a selected category to `/api/forecast`.
2. The backend fetches authenticated-user transactions for that category.
3. The backend sends `{ amount, date }` rows to the FastAPI service.
4. The ML service sorts records, groups them by day, creates a day-indexed time series, and trains a Linear Regression model.
5. The ML response returns predicted spending, historical daily average, and trend.
6. The backend computes percent change and asks Ollama for concise insights.
7. The frontend renders the numbers and generated bullet points.

## Deployment Targets

- Frontend: Vercel project rooted at `/frontend`.
- Backend: Render web service rooted at `/backend`.
- Database: MongoDB Atlas.
- ML Service: Render Docker web service rooted at `/ml-service`, or another container platform.
- Ollama: Local process for demos, documented with `OLLAMA_URL`.

## Environment Variables

Backend:

- `MONGO_URI`
- `JWT_SECRET`
- `PORT`
- `CLIENT_ORIGIN`
- `ML_SERVICE_URL`
- `OLLAMA_URL`
- `OLLAMA_MODEL`

Frontend:

- `VITE_API_URL`

## Production Notes

- Use a strong `JWT_SECRET` and never commit `.env` files.
- Set CORS `CLIENT_ORIGIN` to the deployed frontend URL.
- Use MongoDB Atlas IP access rules appropriate to the hosting provider.
- Ollama must be reachable from the backend for live AI insights. If unavailable, the API returns a numeric fallback insight.
- For production forecasting, persist aggregate features or cache forecast responses if traffic grows.
