from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
import joblib

texts = [
    "good product",
    "excellent product",
    "very good",
    "bad product",
    "terrible quality",
    "very bad",
    "average product",
    "normal product"
]

labels = [
    "positif",
    "positif",
    "positif",
    "negatif",
    "negatif",
    "negatif",
    "neutre",
    "neutre"
]

vectorizer = TfidfVectorizer()

X = vectorizer.fit_transform(texts)

model = LogisticRegression()

model.fit(X, labels)

joblib.dump(model, "/app/model/best_model.pkl")
joblib.dump(vectorizer, "/app/model/tfidf_vectorizer.pkl")

print("Model saved")
