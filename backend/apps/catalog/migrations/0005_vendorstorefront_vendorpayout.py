# Generated manually for VendorStorefront and VendorPayout models

import uuid
from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('catalog', '0004_alter_productimage_image_url'),
        ('orders', '0002_order_carrier_name_order_tracking_number_and_more'),
    ]

    operations = [
        migrations.CreateModel(
            name='VendorStorefront',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_active', models.BooleanField(default=True)),
                ('brand_name', models.CharField(blank=True, default='', max_length=255)),
                ('tagline', models.CharField(blank=True, default='', max_length=255)),
                ('description', models.TextField(blank=True, default='')),
                ('logo_url', models.URLField(blank=True, default='', max_length=1024)),
                ('banner_url', models.URLField(blank=True, default='', max_length=1024)),
                ('warehouse_pincodes', models.JSONField(blank=True, default=list)),
                ('dispatch_sla_hours', models.PositiveIntegerField(default=48)),
                ('certifications', models.JSONField(blank=True, default=list)),
                ('contact_email', models.EmailField(blank=True, default='', max_length=254)),
                ('contact_phone', models.CharField(blank=True, default='', max_length=32)),
                (
                    'bank_details',
                    models.JSONField(
                        blank=True,
                        default=dict,
                        help_text='Keys: accountName, accountNumber, bankName, ifscCode',
                    ),
                ),
                (
                    'user',
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='storefront',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                'ordering': ['-updated_at'],
            },
        ),
        migrations.CreateModel(
            name='VendorPayout',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_active', models.BooleanField(default=True)),
                ('order_number', models.CharField(db_index=True, max_length=64)),
                ('gross_amount', models.DecimalField(decimal_places=2, max_digits=12)),
                ('platform_fee', models.DecimalField(decimal_places=2, max_digits=12)),
                ('net_payout', models.DecimalField(decimal_places=2, max_digits=12)),
                (
                    'status',
                    models.CharField(
                        choices=[
                            ('PENDING_DELIVERY', 'Pending Delivery'),
                            ('SETTLED', 'Settled'),
                            ('PROCESSING', 'Processing'),
                            ('PAID', 'Paid'),
                        ],
                        db_index=True,
                        default='PENDING_DELIVERY',
                        max_length=24,
                    ),
                ),
                (
                    'order',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='vendor_payouts',
                        to='orders.order',
                    ),
                ),
                (
                    'vendor_user',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='vendor_payouts',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                'ordering': ['-created_at'],
                'unique_together': {('vendor_user', 'order')},
            },
        ),
    ]
