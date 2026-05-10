
# Amazon Reviews AI — Analyse des avis clients en temps réel

Mini-Projet Big Data — IASD 2025-2026

## Architecture

```
Kafka Producer → Kafka Topic → Spark Streaming → Prédiction ML → Flask API → MongoDB → Dashboard
```

## Technologies

- **Apache Kafka** — streaming des avis en temps réel
- **Apache Spark MLlib** — traitement et prédiction de sentiment
- **MongoDB** — stockage des prédictions
- **Flask** — API REST + dashboard web
- **Airflow** — orchestration du pipeline
- **Docker** — conteneurisation de tous les services

## Structure du projet

```
├── partie1-kafka/          # Producer/Consumer Kafka
├── partie2-spark/          # Spark Streaming + prédiction
├── partie3-ml/             # Entraînement modèle NLP
└── partie4-backend/        # API Flask + Dashboard + Airflow
```

## Lancement

```bash
cd partie4-backend
docker-compose up -d
```

## Accès

| Service | URL |
|---------|-----|
| Dashboard | http://localhost:5000 |
| Airflow | http://localhost:8081 |
| Spark UI | http://localhost:8080 |

## Modèle ML

- Algorithme : Logistic Regression (Spark MLlib)
- Pipeline NLP : Tokenizer → StopWordsRemover → HashingTF → IDF → LR
- Accuracy : 78.45% — F1-score : 79.69%
- Classes : Positive (score ≥ 4) / Negative (score ≤ 2)

