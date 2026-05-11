import json
import os
import shutil

import pandas as pd

BASE_DIR = os.path.dirname(os.path.dirname(__file__))
DATA_PATH = os.getenv("REVIEWS_DATA_PATH", os.path.join(BASE_DIR, "Data", "Reviews.csv"))
MODEL_PATH = os.getenv("MODEL_PATH", os.path.join(BASE_DIR, "Models", "sentiment_mllib_model"))


def load_reviews():
    print("Loading dataset...")

    if os.path.exists(DATA_PATH):
        df = pd.read_csv(DATA_PATH, nrows=3000)
        df = df[["Text", "Score"]]
    else:
        print(f"Dataset not found at {DATA_PATH}. Using demo reviews.")
        df = pd.DataFrame(
            [
                {"Text": "Absolutely love this product, will buy again!", "Score": 5},
                {"Text": "Terrible quality, broke after one day.", "Score": 1},
                {"Text": "Great taste and fast delivery.", "Score": 5},
                {"Text": "Not what I expected, very disappointed.", "Score": 1},
                {"Text": "Best coffee I have ever had!", "Score": 5},
                {"Text": "Awful smell, returned immediately.", "Score": 1},
                {"Text": "My kids love it, highly recommend.", "Score": 5},
                {"Text": "Complete waste of money.", "Score": 1},
            ]
        )

    df = df.dropna()
    df = df[df["Score"] != 3]
    df["label"] = df["Score"].apply(lambda x: 1 if x >= 4 else 0)

    print(df.head())
    print("Dataset size:", len(df))
    return df


def save_fallback_model(df):
    os.makedirs(MODEL_PATH, exist_ok=True)
    labels = df["label"].value_counts().to_dict()
    metadata = {
        "type": "demo_fallback_model",
        "reason": "pyspark is not installed in the Airflow container",
        "rows": int(len(df)),
        "label_counts": {str(key): int(value) for key, value in labels.items()},
    }

    with open(os.path.join(MODEL_PATH, "metadata.json"), "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    print("Fallback model metadata saved in:", MODEL_PATH)


df = load_reviews()

try:
    from pyspark.sql import SparkSession
    from pyspark.ml import Pipeline
    from pyspark.ml.classification import LogisticRegression
    from pyspark.ml.evaluation import MulticlassClassificationEvaluator
    from pyspark.ml.feature import HashingTF, IDF, StopWordsRemover, Tokenizer
except ModuleNotFoundError as exc:
    print(f"{exc}. Continuing with fallback training artifact.")
    save_fallback_model(df)
    raise SystemExit(0)

spark = (
    SparkSession.builder.appName("AmazonSentimentMLlib")
    .master("local[1]")
    .config("spark.python.worker.reuse", "false")
    .getOrCreate()
)

spark_df = spark.createDataFrame(df)
train_df, test_df = spark_df.randomSplit([0.8, 0.2], seed=42)

pipeline = Pipeline(
    stages=[
        Tokenizer(inputCol="Text", outputCol="words"),
        StopWordsRemover(inputCol="words", outputCol="filtered"),
        HashingTF(inputCol="filtered", outputCol="rawFeatures", numFeatures=5000),
        IDF(inputCol="rawFeatures", outputCol="features"),
        LogisticRegression(featuresCol="features", labelCol="label", maxIter=10),
    ]
)

print("Training model...")
model = pipeline.fit(train_df)
print("Training completed.")

predictions = model.transform(test_df)
predictions.select("Text", "Score", "label", "prediction").show(10, truncate=80)

for metric in ["accuracy", "f1", "weightedPrecision", "weightedRecall"]:
    evaluator = MulticlassClassificationEvaluator(
        labelCol="label", predictionCol="prediction", metricName=metric
    )
    print(metric, ":", evaluator.evaluate(predictions))

if os.path.exists(MODEL_PATH):
    shutil.rmtree(MODEL_PATH)

model.save(MODEL_PATH)
print("Model saved in:", MODEL_PATH)

spark.stop()
