from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import Address
from apps.catalog.models import Category, Product, ProductVariant
from apps.orders.models import Order, OrderItem, OrderStatus
from apps.production.models import ProductionJob, ProductionFile, ProductionJobStatus
from apps.production.services import ProductionJobService, ProductionValidationService, ProductionFileGeneratorService

User = get_user_model()


class ProductionSystemTests(APITestCase):

    def setUp(self):
        self.customer = User.objects.create_user(
            email='customer_prod@vairo.ai',
            username='customer_prod',
            password='Password123!'
        )
        self.staff_user = User.objects.create_user(
            email='staff_prod@vairo.ai',
            username='staff_prod',
            password='Password123!',
            is_staff=True
        )
        self.category = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            product_id='prod-tee-01',
            category=self.category,
            name='Custom Heavy Cotton Tee',
            slug='custom-heavy-cotton-tee',
            base_price=29.99
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            sku='TEE-BLK-L',
            color_name='Black',
            color_hex='#000000',
            size='L',
            price_adjustment=0.00
        )
        self.address = Address.objects.create(
            user=self.customer,
            full_name='Test Customer',
            street_address='123 Main St',
            city='Austin',
            state_province='TX',
            postal_code='78701',
            country='US'
        )
        self.order = Order.objects.create(
            user=self.customer,
            order_number='ORD-PROD-1001',
            shipping_address={'street_address': '123 Main St', 'city': 'Austin'},
            status=OrderStatus.PAID,
            total_amount=29.99
        )
        self.order_item = OrderItem.objects.create(
            order=self.order,
            product=self.product,
            product_name='Custom Heavy Cotton Tee',
            quantity=1,
            unit_price=29.99,
            total_price=29.99
        )

    def test_production_job_creation_and_pipeline(self):
        job = ProductionJobService.create_job_for_order_item(self.order_item)
        self.assertEqual(job.status, ProductionJobStatus.PENDING)
        self.assertEqual(job.order, self.order)

        # Process full pipeline
        updated_job = ProductionJobService.process_job_pipeline(str(job.id))
        self.assertEqual(updated_job.status, ProductionJobStatus.READY)
        self.assertTrue(updated_job.validation_status['is_valid'])
        self.assertTrue(updated_job.files.count() >= 2)

    def test_production_api_permissions(self):
        job = ProductionJobService.create_job_for_order_item(self.order_item)

        # Unauthenticated user access denied
        response = self.client.get('/api/v1/production/jobs/')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

        # Customer user access denied
        self.client.force_authenticate(user=self.customer)
        response = self.client.get('/api/v1/production/jobs/')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        # Staff user access granted
        self.client.force_authenticate(user=self.staff_user)
        response = self.client.get('/api/v1/production/jobs/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        results = response.data['results'] if isinstance(response.data, dict) and 'results' in response.data else response.data
        self.assertTrue(len(results) >= 1)

    def test_invalid_state_transition(self):
        job = ProductionJobService.create_job_for_order_item(self.order_item)
        with self.assertRaises(ValueError):
            ProductionJobService.transition_status(job, ProductionJobStatus.COMPLETED)
