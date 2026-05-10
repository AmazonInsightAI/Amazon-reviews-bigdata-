from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from db import predictions_collection
from datetime import datetime, timezone
import os

app = Flask(__name__)
CORS(app)

DASHBOARD_DIR = os.path.join(os.path.dirname(__file__), 'dashboard')

# sert le dashboard
@app.route("/")
def dashboard():
    return send_from_directory(DASHBOARD_DIR, "index.html")

@app.route("/<path:filename>")
def static_files(filename):
    return send_from_directory(DASHBOARD_DIR, filename)

# reçoit une prédiction depuis Spark
@app.route("/predict", methods=["POST"])
def save_prediction():
    data = request.json
    data["timestamp"] = datetime.now(timezone.utc).isoformat()
    data.setdefault("Id", None)
    data.setdefault("ProductId", "unknown")
    data.setdefault("Score", None)
    predictions_collection.insert_one(data)
    return jsonify({"status": "saved"}), 201

# toutes les prédictions
@app.route("/predictions", methods=["GET"])
def get_predictions():
    docs = list(predictions_collection.find({}, {"_id": 0}))
    return jsonify(docs), 200

# stats globales
@app.route("/stats", methods=["GET"])
def get_stats():
    positive = predictions_collection.count_documents({"sentiment_label": "Positive"})
    negative = predictions_collection.count_documents({"sentiment_label": "Negative"})
    return jsonify({"positive": positive, "negative": negative}), 200

# stats par produit
@app.route("/stats/product/<product_id>", methods=["GET"])
def get_product_stats(product_id):
    positive = predictions_collection.count_documents({"ProductId": product_id, "sentiment_label": "Positive"})
    negative = predictions_collection.count_documents({"ProductId": product_id, "sentiment_label": "Negative"})
    return jsonify({"ProductId": product_id, "positive": positive, "negative": negative}), 200

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)