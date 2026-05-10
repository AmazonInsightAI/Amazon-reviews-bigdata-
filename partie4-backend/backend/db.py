from pymongo import MongoClient
import os

#MONGO_URI = os.getenv("MONGO_URI", "mongodb://admin:admin123@mongodb:27017/amazon_reviews_db?authSource=admin")
MONGO_URI = os.getenv("MONGO_URI", "mongodb://admin:admin123@localhost:27017/amazon_reviews_db?authSource=admin")
client = MongoClient(MONGO_URI)

db = client["amazon_reviews_db"]

# collection = table
predictions_collection = db["predictions"]