from db import predictions_collection
from datetime import datetime, timedelta, timezone
import random

products = ["B001E4KFG0", "B003B3OOPA", "B000LQOCH0"]
texts = [
    "Absolutely love this product, will buy again!",
    "Terrible quality, broke after one day.",
    "Great taste and fast delivery.",
    "Not what I expected, very disappointed.",
    "Best coffee I have ever had!",
    "Awful smell, returned immediately.",
    "My kids love it, highly recommend.",
    "Complete waste of money."
]

predictions_collection.delete_many({})

for i in range(50):
    sentiment = random.choice(["Positive", "Negative"])
    date = datetime.now(timezone.utc) - timedelta(days=random.randint(0, 30))
    predictions_collection.insert_one({
        "Id": i + 1,
        "ProductId": random.choice(products),
        "Score": random.randint(1, 5),
        "Text": random.choice(texts),
        "prediction": 1.0 if sentiment == "Positive" else 0.0,
        "sentiment_label": sentiment,
        "timestamp": date.isoformat()
    })

print("50 prédictions insérées.")