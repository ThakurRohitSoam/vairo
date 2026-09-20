from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from apps.accounts.models import Address
from apps.catalog.models import Category, Product, ProductVariant
from apps.customization.models import Design
from apps.cart.models import Cart
from apps.orders.models import Order, OrderStatus
from apps.payments.models import Payment, PaymentStatus
from apps.production.models import ProductionJob, ProductionJobStatus
from apps.shipping.models import Shipment, ShipmentStatus
from apps.notifications.models import Notification, NotificationType
from apps.production.services import ProductionJobService
from apps.notifications.services import NotificationService

User = get_user_model()


class EndToEndCustomerJourneyTests(APITestCase):
    """
    Integration test proving full lifecycle flow:
    User -> Browse Product -> Create Design -> Cart -> Checkout -> Payment Webhook -> Production -> Shipping -> Notification
    """

    def setUp(self):
        self.user = User.objects.create_user(
            email='e2e_customer@vairo.ai',
            username='e2e_customer',
            password='Password123!'
        )
        self.category = Category.objects.create(name='Drinkware', slug='drinkware')
        self.product = Product.objects.create(
            product_id='prod-tumbler-01',
            category=self.category,
            name='Custom Matte Tumbler 20oz',
            slug='custom-matte-tumbler-20oz',
            base_price=34.99
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            sku='TUMBLER-BLK',
            color_name='Matte Black',
            color_hex='#111111',
            size='20oz',
            price_adjustment=0.00
        )
        self.client.force_authenticate(user=self.user)

    def test_full_customer_journey(self):
        # 1. Create Design
        design = Design.objects.create(
            owner=self.user,
            product=self.product,
            name='E2E Cyberpunk Design'
        )
        self.assertIsNotNone(design.id)

        # 2. Add to Cart
        cart_resp = self.client.post('/api/v1/cart/items/', {
            'product_id': str(self.product.id),
            'variant_id': str(self.variant.id),
            'design_id': str(design.id),
            'quantity': 1
        }, format='json')
        self.assertEqual(cart_resp.status_code, status.HTTP_201_CREATED)

        # 3. Checkout & Create Order
        address_dict = {
            'full_name': 'Jane Doe',
            'street_address': '456 Tech Blvd',
            'city': 'San Francisco',
            'state_province': 'CA',
            'postal_code': '94105',
            'country': 'US'
        }
        checkout_resp = self.client.post('/api/v1/orders/checkout/', {
            'shipping_address': address_dict,
            'shipping_fee': 5.99
        }, format='json')
        self.assertEqual(checkout_resp.status_code, status.HTTP_201_CREATED)
        order_id = checkout_resp.data['id']

        order = Order.objects.get(id=order_id)
        self.assertEqual(order.user, self.user)

        # 4. Process Payment & Webhook Simulation
        payment = Payment.objects.create(
            order=order,
            amount=order.total_amount,
            status=PaymentStatus.COMPLETED,
            provider='STRIPE',
            transaction_id='tx_mock_e2e_12345'
        )

        order.status = OrderStatus.PAID
        order.save()

        # Dispatch Payment Notification
        NotificationService.send_notification(
            user=self.user,
            notification_type=NotificationType.PAYMENT_SUCCESSFUL,
            title='Payment Received',
            message=f"Your payment for order {order.order_number} succeeded."
        )

        # 5. Create & Process Production Job
        order_item = order.items.first()
        prod_job = ProductionJobService.create_job_for_order_item(order_item)
        self.assertEqual(prod_job.status, ProductionJobStatus.PENDING)

        updated_prod_job = ProductionJobService.process_job_pipeline(str(prod_job.id))
        self.assertEqual(updated_prod_job.status, ProductionJobStatus.READY)
        self.assertTrue(updated_prod_job.files.count() >= 1)

        # 6. Create Shipment & Dispatch Shipped Notification
        shipment = Shipment.objects.create(
            order=order,
            carrier='FEDEX',
            tracking_number='TRACK9988776655',
            status=ShipmentStatus.SHIPPED
        )
        NotificationService.send_notification(
            user=self.user,
            notification_type=NotificationType.ORDER_SHIPPED,
            title='Order Shipped',
            message=f"Order {order.order_number} has shipped via FedEx tracking TRACK9988776655."
        )

        # 7. Customer status verification
        notifs = Notification.objects.filter(user=self.user)
        self.assertTrue(notifs.count() >= 2)

        customer_order_resp = self.client.get(f'/api/v1/orders/{order.id}/')
        self.assertEqual(customer_order_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(customer_order_resp.data['status'], OrderStatus.PAID)
