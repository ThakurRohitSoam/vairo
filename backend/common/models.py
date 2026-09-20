import uuid
from django.db import models


class TimeStampedUUIDModel(models.Model):
    """
    Abstract base model that provides self-updating `created_at` and `updated_at`
    fields, a UUID primary key `id`, and an `is_active` soft-deletion flag.
    """
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False
    )
    is_active = models.BooleanField(
        default=True,
        help_text="Designates whether this object should be treated as active."
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
        help_text="Timestamp when the object was created."
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        help_text="Timestamp when the object was last updated."
    )

    class Meta:
        abstract = True
        ordering = ['-created_at']
