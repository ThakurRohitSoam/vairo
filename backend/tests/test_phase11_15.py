from decimal import Decimal
from django.test import TestCase
from rest_framework.test import APIClient
from rest_framework import status
from apps.accounts.models import User
from apps.catalog.models import Category, Product
from apps.customization.models import Design
from apps.cart.services import CartService
from apps.orders.models import Order, OrderStatus
from apps.payments.models import Payment, PaymentStatus
from apps.shipping.models import ShippingMethod, Shipment, ShipmentStatus
from apps.visualization.models import Mockup
from apps.visualization.services import MockupService


class Phase11To15Tests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@vairo.com',
            password='Password123!',
            first_name='Test',
            last_name='User'
        )
        self.category = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            name='Custom Heavyweight T-Shirt',
            slug='tshirt-001',
            category=self.category,
            base_price=Decimal('24.99'),
            print_price=Decimal('5.00'),
            status=Product.Status.ACTIVE
        )
        self.design = Design.objects.create(
            owner=self.user,
            product=self.product,
            name='Prismatic Tiger'
        )
        self.client.force_authenticate(user=self.user)

    # --- Phase 11: Mockups & Visualization ---
    def test_mockup_service_and_api(self):
        mockup = MockupService.generate_mockup(
            product=self.product,
            color_hex='#111827',
            view_angle='front',
            design=self.design,
            user=self.user
        )
        self.assertIsInstance(mockup, Mockup)
        self.assertEqual(mockup.product, self.product)
        self.assertEqual(mockup.color_hex, '#111827')

        # API Test
        response = self.client.post('/api/v1/visualization/generate-mockup/', {
            'product_id': str(self.product.id),
            'color_hex': '#111827',
            'view_angle': 'back',
            'design_id': str(self.design.id)
        }, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['view_angle'], 'back')

    # --- Phase 12 & 13: Cart, Checkout & Order Creation ---
    def test_cart_to_order_checkout_flow(self):
        cart = CartService.get_or_create_cart(user=self.user)
        CartService.add_item(
            cart=cart,
            product_id=str(self.product.id),
            quantity=2,
            options={'color': 'Black', 'colorHex': '#111827', 'size': 'L'}
        )

        response = self.client.post('/api/v1/orders/checkout/', {
            'shipping_address': {
                'full_name': 'Test User',
                'street_address': '123 Innovation Way',
                'city': 'San Francisco',
                'state': 'CA',
                'postal_code': '94105',
                'country': 'USA'
            },
            'shipping_fee': 5.99
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        order_id = response.data['id']
        order = Order.objects.get(id=order_id)
        
        self.assertEqual(order.status, OrderStatus.PENDING)
        # 2 items * ($24.99 + $5.00) = $59.98 subtotal
        self.assertEqual(order.subtotal, Decimal('59.98'))
        self.assertGreater(order.total_amount, Decimal('60.00'))
        self.assertEqual(order.items.count(), 1)

    # --- Phase 14: Payments ---
    def test_payment_intent_confirm_and_webhook(self):
        # Create an order first
        cart = CartService.get_or_create_cart(user=self.user)
        CartService.add_item(cart=cart, product_id=str(self.product.id), quantity=1)
        order_res = self.client.post('/api/v1/orders/checkout/', {
            'shipping_address': {'street': '123 Main St'}
        }, format='json')
        order_id = order_res.data['id']

        # 1. Create intent
        intent_res = self.client.post('/api/v1/payments/create-intent/', {
            'order_id': order_id,
            'provider': 'mock'
        }, format='json')
        self.assertEqual(intent_res.status_code, status.HTTP_201_CREATED)
        payment_id = intent_res.data['id']
        tx_id = intent_res.data['transaction_id']

        # 2. Confirm payment
        confirm_res = self.client.post('/api/v1/payments/confirm/', {
            'payment_id': payment_id
        }, format='json')
        self.assertEqual(confirm_res.status_code, status.HTTP_200_OK)
        self.assertEqual(confirm_res.data['status'], PaymentStatus.COMPLETED)

        # Order should now be marked PAID
        order = Order.objects.get(id=order_id)
        self.assertEqual(order.status, OrderStatus.PAID)

        # 3. Webhook handler
        webhook_res = self.client.post('/api/v1/payments/webhook/', {
            'type': 'payment_intent.succeeded',
            'transaction_id': tx_id
        }, format='json')
        self.assertEqual(webhook_res.status_code, status.HTTP_200_OK)
        self.assertEqual(webhook_res.data['status'], 'processed')

    # --- Phase 15: Shipping ---
    def test_shipping_methods_and_shipment_workflow(self):
        # 1. Shipping methods API
        methods_res = self.client.get('/api/v1/shipping-methods/')
        self.assertEqual(methods_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(methods_res.data), 3)

        # 2. Create order & shipment
        cart = CartService.get_or_create_cart(user=self.user)
        CartService.add_item(cart=cart, product_id=str(self.product.id), quantity=1)
        order_res = self.client.post('/api/v1/orders/checkout/', {
            'shipping_address': {'street': '123 Main St'}
        }, format='json')
        order_id = order_res.data['id']

        shipment_res = self.client.post('/api/v1/shipments/create-shipment/', {
            'order_id': order_id,
            'method_code': 'standard'
        }, format='json')
        self.assertEqual(shipment_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(shipment_res.data['status'], ShipmentStatus.PENDING)
        self.assertTrue(shipment_res.data['tracking_number'].startswith('TRK-'))
