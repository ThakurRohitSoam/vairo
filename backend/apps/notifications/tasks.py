import logging
from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)


@shared_task(name='apps.notifications.tasks.send_email_notification_task', bind=True, max_retries=3)
def send_email_notification_task(self, user_email: str, subject: str, body: str, html_body: str = None):
    """
    Celery task to asynchronously send email notifications.
    """
    logger.info(f"Sending email notification to {user_email}: {subject}")
    try:
        from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'notifications@vairo.ai')
        send_mail(
            subject=subject,
            message=body,
            from_email=from_email,
            recipient_list=[user_email],
            html_message=html_body,
            fail_silently=False,
        )
        return {"recipient": user_email, "subject": subject, "status": "SENT"}
    except Exception as exc:
        logger.error(f"Failed to send email to {user_email}: {exc}")
        raise self.retry(exc=exc, countdown=30)
