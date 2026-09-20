import logging
from django.conf import settings
from apps.notifications.models import Notification, NotificationType
from apps.notifications.tasks import send_email_notification_task

logger = logging.getLogger(__name__)


class NotificationService:
    """
    Unified service for dispatching in-app notifications, emails, and WebSocket events.
    """

    @classmethod
    def send_notification(
        cls,
        user,
        notification_type: str,
        title: str,
        message: str,
        data: dict = None,
        send_email: bool = True
    ) -> Notification:
        if data is None:
            data = {}

        # 1. Create DB Notification record
        notification = Notification.objects.create(
            user=user,
            type=notification_type,
            title=title,
            message=message,
            data=data,
            read=False
        )

        # 2. Trigger async email if requested and user has email
        if send_email and getattr(user, 'email', None):
            email_subject = f"[Vairo] {title}"
            email_body = f"Hello {user.username or 'Customer'},\n\n{message}\n\nThank you for choosing Vairo AI."
            html_body = f"""
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                <h2 style="color: #6366f1;">Vairo Notification</h2>
                <p><strong>{title}</strong></p>
                <p>{message}</p>
                <hr style="border: 0; border-top: 1px solid #eee;" />
                <p style="font-size: 12px; color: #777;">This is an automated notification from Vairo AI Platform.</p>
            </div>
            """

            is_testing = getattr(settings, 'TESTING', False) or getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False)
            if is_testing:
                send_email_notification_task(user.email, email_subject, email_body, html_body)
            else:
                send_email_notification_task.delay(user.email, email_subject, email_body, html_body)

        # 3. Attempt Realtime Channels Broadcast
        try:
            from channels.layers import get_channel_layer
            from asgiref.sync import async_to_sync

            channel_layer = get_channel_layer()
            if channel_layer:
                group_name = f"user_{user.id}"
                async_to_sync(channel_layer.group_send)(
                    group_name,
                    {
                        "type": "notification_message",
                        "notification": {
                            "id": str(notification.id),
                            "type": notification.type,
                            "title": notification.title,
                            "message": notification.message,
                            "data": notification.data,
                            "created_at": notification.created_at.isoformat()
                        }
                    }
                )
        except Exception as e:
            logger.debug(f"Channels realtime dispatch skipped or unavailable: {e}")

        return notification
