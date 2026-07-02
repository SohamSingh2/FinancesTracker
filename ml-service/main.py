from datetime import datetime
from typing import Literal

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from sklearn.linear_model import LinearRegression


app = FastAPI(title="Finance Forecasting Service", version="1.0.0")


class TransactionInput(BaseModel):
    amount: float = Field(gt=0)
    date: datetime


class ForecastRequest(BaseModel):
    transactions: list[TransactionInput]


class ForecastResponse(BaseModel):
    predicted_spending: float
    average_spending: float
    trend: Literal["increasing", "decreasing", "stable"]


@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-forecast"}


@app.post("/forecast", response_model=ForecastResponse)
def forecast(payload: ForecastRequest):
    if len(payload.transactions) < 2:
        raise HTTPException(status_code=400, detail="At least two transactions are required")

    rows = [{"amount": tx.amount, "date": tx.date.date()} for tx in payload.transactions]
    frame = pd.DataFrame(rows).sort_values("date")
    daily = frame.groupby("date", as_index=False)["amount"].sum().sort_values("date")

    if len(daily) < 2:
        average = float(daily["amount"].mean())
        return ForecastResponse(
            predicted_spending=round(average, 2),
            average_spending=round(average, 2),
            trend="stable",
        )

    daily["day_index"] = np.arange(len(daily))
    x = daily[["day_index"]].to_numpy()
    y = daily["amount"].to_numpy()

    model = LinearRegression()
    model.fit(x, y)

    next_index = np.array([[len(daily)]])
    predicted = max(float(model.predict(next_index)[0]), 0.0)
    average = float(daily["amount"].mean())
    slope = float(model.coef_[0])

    stability_band = max(average * 0.03, 1.0)
    if slope > stability_band:
        trend = "increasing"
    elif slope < -stability_band:
        trend = "decreasing"
    else:
        trend = "stable"

    return ForecastResponse(
        predicted_spending=round(predicted, 2),
        average_spending=round(average, 2),
        trend=trend,
    )
