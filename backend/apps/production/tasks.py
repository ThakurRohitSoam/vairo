import logging
from celery import shared_task
from apps.production.services import ProductionJobService

logger = logging.getLogger(__name__)


@shared_task(name='apps.production.tasks.process_production_job_task', bind=True, max_retries=3, default_retry_delay=60)
def process_production_job_task(self, job_id: str):
    """
    Celery task to validate production job and render print-ready production files.
    """
    logger.info(f"Executing Celery task process_production_job_task for job {job_id}")
    try:
        job = ProductionJobService.process_job_pipeline(job_id)
        return {"job_id": job_id, "status": job.status if job else "NOT_FOUND"}
    except Exception as exc:
        logger.error(f"Error processing production job task {job_id}: {exc}")
        raise self.retry(exc=exc)
