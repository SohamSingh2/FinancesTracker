# Deployment Guide

## MongoDB Atlas

1. Create a free or dedicated MongoDB Atlas cluster.
2. Create a database user.
3. Add the backend host to network access rules.
4. Copy the connection string into `MONGO_URI`.

## Backend on Render

1. Create a new Web Service from the GitHub repository.
2. Set root directory to `backend`.
3. Build command: `npm install`.
4. Start command: `npm start`.
5. Add environment variables from `backend/.env.example`.

## ML Service on Render

1. Create a new Web Service from the same repository.
2. Set root directory to `ml-service`.
3. Choose Docker deployment.
4. After deployment, copy the public service URL into backend `ML_SERVICE_URL`.

## Frontend on Vercel

1. Import the GitHub repository.
2. Set root directory to `frontend`.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Add `VITE_API_URL=https://your-backend.example.com/api`.

## Ollama

For local demos:

```bash
ollama pull llama3
ollama serve
```

Set backend `OLLAMA_URL=http://localhost:11434` when the backend runs on the same machine. For a hosted backend, use a reachable Ollama host or replace this integration with a hosted LLM provider.
