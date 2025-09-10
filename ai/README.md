## 셀러리 실행
celery -A app.config.celery_config worker --concurrency=4
워커 4명

## fastAPI 실행
uvicorn app.main:app --reload