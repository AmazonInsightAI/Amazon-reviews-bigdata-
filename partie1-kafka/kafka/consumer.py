from kafka import KafkaConsumer
import json

consumer = KafkaConsumer(
    'amazon_reviews',
    bootstrap_servers='127.0.0.1:9092',
    auto_offset_reset='latest',   # 🔥 ignore anciens messages
    enable_auto_commit=True,
    group_id=None,                # 🔥 pas de cache
    value_deserializer=lambda x: x  # 🔥 NE PAS mettre json ici
)

print("En attente des messages...")

for message in consumer:
    try:
        data = json.loads(message.value.decode('utf-8'))
        print("Reçu :", data)
    except Exception as e:
        print("Message ignoré (non JSON)")