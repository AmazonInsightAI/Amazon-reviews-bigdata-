from pyspark.sql import SparkSession
from pyspark.sql.types import StructType, StringType, IntegerType
from pyspark.sql.functions import col, from_json, when
from pyspark.ml.pipeline import PipelineModel

MODEL_PATH = "/opt/spark/work-dir/Models/sentiment_mllib_model"

spark = SparkSession.builder \
    .appName("KafkaSparkConsumer") \
    .master("local[1]") \
    .getOrCreate()

spark.sparkContext.setLogLevel("ERROR")

schema = StructType() \
    .add("text", StringType()) \
    .add("score", IntegerType())

df = spark.readStream \
    .format("kafka") \
    .option("kafka.bootstrap.servers", "kafka:9092") \
    .option("subscribe", "reviews") \
    .load()

json_df = df.selectExpr("CAST(value AS STRING)")

parsed_df = json_df.select(
    from_json(col("value"), schema).alias("data")
).select("data.*")

parsed_df = parsed_df.withColumnRenamed("text", "Text")

model = PipelineModel.load(MODEL_PATH)

predictions = model.transform(parsed_df)

output = predictions.select(
    "Text",
    "prediction"
).withColumn(
    "sentiment_label",
    when(col("prediction") == 1.0, "Positive").otherwise("Negative")
)
query = output.writeStream \
    .outputMode("append") \
    .format("console") \
    .start()

query.awaitTermination()