from kafka import KafkaProducer
import pandas as pd
import json
import time

# Connexion Kafka
producer = KafkaProducer(
    bootstrap_servers='127.0.0.1:9093',
    value_serializer=lambda v: json.dumps(v).encode('utf-8')
)

# Charger le fichier CSV
df = pd.read_csv("../data/Reviews.csv")

# Prendre un échantillon (important pour test rapide)
df = df.sample(50)

print("Début envoi des messages...")

# Envoyer les données ligne par ligne
for _, row in df.iterrows():
    message = {
        "Id": int(row["Id"]),
        "ProductId": str(row["ProductId"]),
        "Score": int(row["Score"]),
        "Text": str(row["Text"])
    }

    producer.send("amazon_reviews", value=message)
    print("Envoyé :", message)

    time.sleep(1)  # simulation temps réel

producer.flush()
print("Fin d'envoi")