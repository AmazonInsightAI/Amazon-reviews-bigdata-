from kafka import KafkaProducer
import pandas as pd
import json
import time

producer = KafkaProducer(
    bootstrap_servers='localhost:9093',
    value_serializer=lambda v: json.dumps(v).encode('utf-8')
)

df = pd.read_csv("Data/Reviews.csv", nrows=20)

for _, row in df.iterrows():

    message = {
        "text": str(row["Text"]),
        "score": int(row["Score"])
    }

    producer.send("reviews", message)

    print("Sent:", message)

    time.sleep(2)

producer.flush()