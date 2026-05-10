import os
import shutil
import pandas as pd

from pyspark.sql import SparkSession
from pyspark.ml import Pipeline
from pyspark.ml.feature import Tokenizer, StopWordsRemover, HashingTF, IDF
from pyspark.ml.classification import LogisticRegression
from pyspark.ml.evaluation import MulticlassClassificationEvaluator
DATA_PATH = "/opt/spark/work-dir/Data/Reviews.csv"
MODEL_PATH = "/opt/spark/work-dir/Models/sentiment_mllib_model"

print("Loading dataset...")

df = pd.read_csv(DATA_PATH, nrows=3000)

df = df[["Text", "Score"]]
df = df.dropna()
df = df[df["Score"] != 3]

df["label"] = df["Score"].apply(lambda x: 1 if x >= 4 else 0)

print(df.head())
print("Dataset size:", len(df))

spark = SparkSession.builder \
    .appName("AmazonSentimentMLlib") \
    .master("local[1]") \
    .config("spark.driver.extraJavaOptions", "-Djava.io.tmpdir=C:/tmp") \
    .config("spark.executor.extraJavaOptions", "-Djava.io.tmpdir=C:/tmp") \
    .config("spark.python.worker.reuse", "false") \
    .getOrCreate()

spark_df = spark.createDataFrame(df)

train_df, test_df = spark_df.randomSplit([0.8, 0.2], seed=42)

tokenizer = Tokenizer(inputCol="Text", outputCol="words")
remover = StopWordsRemover(inputCol="words", outputCol="filtered")
hashing_tf = HashingTF(inputCol="filtered", outputCol="rawFeatures", numFeatures=5000)
idf = IDF(inputCol="rawFeatures", outputCol="features")

lr = LogisticRegression(
    featuresCol="features",
    labelCol="label",
    maxIter=10
)

pipeline = Pipeline(stages=[
    tokenizer,
    remover,
    hashing_tf,
    idf,
    lr
])

print("Training model...")
model = pipeline.fit(train_df)
print("Training completed.")

predictions = model.transform(test_df)

predictions.select(
    "Text",
    "Score",
    "label",
    "prediction"
).show(10, truncate=80)

for metric in ["accuracy", "f1", "weightedPrecision", "weightedRecall"]:
    evaluator = MulticlassClassificationEvaluator(
        labelCol="label",
        predictionCol="prediction",
        metricName=metric
    )
    print(metric, ":", evaluator.evaluate(predictions))

if os.path.exists(MODEL_PATH):
    shutil.rmtree(MODEL_PATH)

model.save(MODEL_PATH)

print("Model saved in:", MODEL_PATH)

spark.stop()
