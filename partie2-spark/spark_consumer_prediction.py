from pyspark.sql import SparkSession
from pyspark.sql.functions import col, from_json, when
from pyspark.sql.types import StructType, StringType, IntegerType
from pyspark.ml.pipeline import PipelineModel
import requests

MODEL_PATH = "/opt/spark/work-dir/model"

spark = SparkSession.builder \
    .appName("KafkaSparkConsumer") \
    .getOrCreate()

spark.sparkContext.setLogLevel("ERROR")

schema = StructType() \
    .add("Id", IntegerType()) \
    .add("ProductId", StringType()) \
    .add("Score", IntegerType()) \
    .add("Text", StringType())

df = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "kafka:9092") \
    .option("subscribe", "amazon_reviews") \
    .option("startingOffsets", "latest") \
    .load()

parsed_df = df.selectExpr("CAST(value AS STRING)") \
    .select(from_json(col("value"), schema).alias("data")) \
    .select("data.*")

model = PipelineModel.load(MODEL_PATH)

predictions = model.transform(parsed_df).withColumn(
    "sentiment_label",
    when(col("prediction") == 1.0, "Positive").otherwise("Negative")
)

def send_to_flask(batch_df, batch_id):
    for row in batch_df.collect():
        try:
            requests.post("http://flask-api:5000/predict", json={
                "Id": row["Id"],
                "ProductId": row["ProductId"],
                "Score": row["Score"],
                "Text": row["Text"],
                "prediction": float(row["prediction"]),
                "sentiment_label": row["sentiment_label"]
            })
        except Exception as e:
            print("Erreur Flask:", e)

query = predictions.writeStream \
    .outputMode("append") \
    .foreachBatch(send_to_flask) \
    .start()

query.awaitTermination()