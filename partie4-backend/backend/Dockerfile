FROM python:3.10-slim

WORKDIR /app

COPY partie4-backend/backend/requirements.txt .
RUN pip install -r requirements.txt

COPY partie4-backend/backend/ .
COPY partie4-backend/dashboard/ ./dashboard

CMD ["python", "app.py"]