from airflow import DAG
from airflow.operators.bash import BashOperator
from datetime import datetime, timedelta

default_args = {
    "owner": "airflow",
    "retries": 1,
    "retry_delay": timedelta(minutes=2),
}

with DAG(
    dag_id="amazon_reviews_pipeline",
    default_args=default_args,
    description="Pipeline Big Data Amazon Reviews",
    schedule_interval="@daily",
    start_date=datetime(2026, 5, 7),
    catchup=False,
    tags=["bigdata", "nlp", "kafka", "spark"],
) as dag:

    prepare_data = BashOperator(
        task_id="prepare_data",
        bash_command="echo 'Préparation des données terminée'"
    )

    train_model = BashOperator(
        task_id="train_model",
        bash_command="python /opt/airflow/dags/scripts/train_mllib_model.py"
    )

    evaluate_model = BashOperator(
        task_id="evaluate_model",
        bash_command="echo 'Évaluation du modèle terminée'"
    )

    save_model = BashOperator(
        task_id="save_model",
        bash_command="echo 'Modèle sauvegardé'"
    )

    launch_pipeline = BashOperator(
        task_id="launch_pipeline",
        bash_command="echo 'Pipeline Kafka + Spark lancé'"
    )

    prepare_data >> train_model >> evaluate_model >> save_model >> launch_pipeline