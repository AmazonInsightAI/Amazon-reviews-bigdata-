from pyspark.sql import SparkSession
from pyspark.sql.functions import from_json, col
from pyspark.sql.types import StructType, StructField, StringType, IntegerType
import os, sys

# =========================
# Fix Python Spark Windows
# =========================
os.environ["PYSPARK_PYTHON"] = sys.executable
os.environ["PYSPARK_DRIVER_PYTHON"] = sys.executable

# =========================
# Spark Session (DOCKER SAFE)
# =========================
spark = SparkSession.builder \
    .appName("KafkaSparkStreaming") \
    .master("local[*]") \
    .getOrCreate()

spark.sparkContext.setLogLevel("WARN")

# =========================
# Kafka Source (IMPORTANT FIX)
# =========================
df = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "kafka:9092") \
    .option("subscribe", "amazon_reviews") \
    .option("startingOffsets", "latest") \
    .load()

# =========================
# Schema
# =========================
schema = StructType([
    StructField("Id", IntegerType()),
    StructField("ProductId", StringType()),
    StructField("Score", IntegerType()),
    StructField("Text", StringType())
])

# =========================
# Parse JSON
# =========================
json_df = df.selectExpr("CAST(value AS STRING)") \
    .select(from_json(col("value"), schema).alias("data")) \
    .select("data.*")

# =========================
# Output
# =========================
query = json_df.writeStream \
    .format("console") \
    .outputMode("append") \
    .start()

query.awaitTermination()