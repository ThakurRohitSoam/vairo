from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.mail import send_mail
from django.conf import settings
from django.db.models import Count, Q
from apps.cart.services import CartService
from apps.shipping.models import ShippingMethod
from .models import Order, OrderStatus
from .serializers import OrderSerializer, CheckoutRequestSerializer, OrderStatusUpdateSerializer
from .services import OrderService


def _is_vendor_or_staff(user) -> bool:
    if not user or not user.is_authenticated:
        return False
    if user.is_staff or user.is_superuser:
        return True
    return (getattr(user, 'role', '') or '').lower() in {'vendor', 'staff', 'admin', 'production'}


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API ViewSet for managing orders and performing checkout.
    Strictly scoped: unauthenticated users never receive other users' orders.
    """
    queryset = Order.objects.all().prefetch_related('items')
    serializer_class = OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_permissions(self):
        if self.action == 'checkout':
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if not user or not user.is_authenticated:
            return Order.objects.none()
        if user.is_staff or user.is_superuser or (getattr(user, 'role', '') or '').lower() in {'admin', 'staff', 'production'}:
            return queryset
        if (getattr(user, 'role', '') or '').lower() == 'vendor':
            return queryset.filter(
                Q(user=user) | Q(items__product__vendor__user=user)
            ).distinct()
        return queryset.filter(user=user)

    @action(detail=False, methods=['post'], url_path='checkout')
    def checkout(self, request):
        serializer = CheckoutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user if request.user.is_authenticated else None
        session_id = (
            request.headers.get('X-Session-Key')
            or request.META.get('HTTP_X_SESSION_ID')
            or request.session.session_key
            or ''
        )
        cart = CartService.get_or_create_cart(user=user, session_key=session_id)

        if not cart.items.exists():
            return Response({'error': 'Cart is empty'}, status=status.HTTP_400_BAD_REQUEST)

        # Authoritatively look up shipping fee from ShippingMethod when method code is given
        shipping_fee = data.get('shipping_fee', 0.00)
        method_code = (data.get('shipping_method_code') or '').strip()
        if method_code:
            method = ShippingMethod.objects.filter(code__iexact=method_code, is_active=True).first()
            if method:
                shipping_fee = method.base_cost

        try:
            order = OrderService.create_order_from_cart(
                cart=cart,
                shipping_address=data['shipping_address'],
                billing_address=data.get('billing_address'),
                shipping_fee=shipping_fee,
                user=user
            )
            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        if not _is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required to update order status.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)

        old_status = order.status
        order = serializer.save()

        if old_status != order.status:
            if order.status == OrderStatus.DESIGN_APPROVED:
                self._send_approval_email(order)
            elif order.status == OrderStatus.SHIPPED:
                self._send_shipped_email(order)

        return Response(OrderSerializer(order).data)

    @action(detail=False, methods=['get'], url_path='dashboard-metrics')
    def dashboard_metrics(self, request):
        """
        Returns live metrics for the vendor production hub dashboard.
        """
        if not _is_vendor_or_staff(request.user):
            return Response(
                {'detail': 'Vendor or staff account required.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        qs = self.get_queryset()
        metrics = qs.aggregate(
            active_jobs=Count('id', filter=Q(status__in=[
                OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.DESIGN_APPROVED, OrderStatus.PROCESSING
            ])),
            total_completed=Count('id', filter=Q(status__in=[
                OrderStatus.DELIVERED, OrderStatus.SHIPPED
            ])),
            total_orders=Count('id')
        )

        active_jobs = metrics['active_jobs']
        total_orders = metrics['total_orders']
        total_completed = metrics['total_completed']
        success_rate = round((total_completed / total_orders) * 100, 1) if total_orders > 0 else 100.0

        return Response({
            "activeJobs": active_jobs,
            "successRate": f"{success_rate}%",
            "avgProcessingTime": "24 hrs" if total_orders > 0 else "-",
            "totalCompleted": total_completed
        })

    def _send_approval_email(self, order):
        subject = f"Your Design for Order {order.order_number} has been Approved!"
        frontend_url = getattr(settings, 'FRONTEND_URL', 'http://localhost:3000').rstrip('/')
        payment_link = f"{frontend_url}/checkout/payment/{order.id}"
        message = (
            f"Good news! The vendor has approved your design.\n\n"
            f"Please proceed to payment to finalize your order: {payment_link}\n\n"
            f"Thank you,\nVairo AI Team"
        )

        recipient_email = order.user.email if order.user else order.shipping_address.get('email')
        if recipient_email:
            try:
                send_mail(
                    subject,
                    message,
                    getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vairo.ai'),
                    [recipient_email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send email: {e}")

    def _send_shipped_email(self, order):
        subject = f"Order {order.order_number} has been Shipped!"
        message = (
            f"Your order has been shipped via {order.carrier_name}.\n"
            f"Tracking Number: {order.tracking_number}\n\n"
            f"Thank you,\nVairo AI Team"
        )

        recipient_email = order.user.email if order.user else order.shipping_address.get('email')
        if recipient_email:
            try:
                send_mail(
                    subject,
                    message,
                    getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@vairo.ai'),
                    [recipient_email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send email: {e}")
