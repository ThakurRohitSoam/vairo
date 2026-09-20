import logging
from django.utils import timezone
from celery import shared_task
from apps.ai.models import AIJob, JobStatus, JobType
from apps.ai.providers import get_ai_provider

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=5)
def process_ai_job_task(self, job_id: str):
    """
    Asynchronous Celery task processing AI jobs (text-to-image, background removal, upscaling).
    Updates job status cleanly and attaches generated output assets.
    """
    try:
        job = AIJob.objects.get(id=job_id)
    except AIJob.DoesNotExist:
        logger.error(f"AIJob '{job_id}' not found.")
        return

    if job.status == JobStatus.CANCELLED:
        logger.info(f"AIJob '{job_id}' was cancelled by user. Skipping execution.")
        return

    job.status = JobStatus.PROCESSING
    job.started_at = timezone.now()
    job.progress_percent = 25
    job.save(update_fields=['status', 'started_at', 'progress_percent', 'updated_at'])

    try:
        provider = get_ai_provider(job.model.provider if job.model else None)
        params = job.parameters or {}
        user = job.user

        if job.job_type in [JobType.TEXT_TO_IMAGE, JobType.IMAGE_TO_IMAGE]:
            prompt = params.get('prompt', 'Custom Merchandise Design')
            job.progress_percent = 50
            job.save(update_fields=['progress_percent'])

            output_assets = provider.generate_image(prompt, params, user=user)
            job.output_assets.set(output_assets)

            # Update associated AIGeneration record if exists
            if hasattr(job, 'generation') and output_assets:
                generation = job.generation
                generation.output_asset = output_assets[0]
                generation.save(update_fields=['output_asset'])

        elif job.job_type == JobType.BG_REMOVAL:
            input_asset = job.input_assets.first()
            if not input_asset:
                raise ValueError("Background removal job requires at least one input asset.")

            output_asset = provider.remove_background(input_asset, params, user=user)
            job.output_assets.add(output_asset)

        job.status = JobStatus.COMPLETED
        job.progress_percent = 100
        job.completed_at = timezone.now()
        job.save(update_fields=['status', 'progress_percent', 'completed_at', 'updated_at'])
        logger.info(f"AIJob '{job_id}' completed successfully.")

    except Exception as exc:
        logger.error(f"Error processing AIJob '{job_id}': {exc}", exc_info=True)
        job.status = JobStatus.FAILED
        job.error_message = str(exc)
        job.save(update_fields=['status', 'error_message', 'updated_at'])
        # Retry for transient network issues if needed
        if self.request.retries < self.max_retries:
            raise self.retry(exc=exc)
