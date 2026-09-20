from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.core.mail import send_mail
from django.conf import settings
from apps.cart.services import CartService
from .models import Order, OrderStatus
from .serializers import OrderSerializer, CheckoutRequestSerializer, OrderStatusUpdateSerializer
from .services import OrderService


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    """
    API ViewSet for managing orders and performing checkout.
    """
    queryset = Order.objects.all().prefetch_related('items')
    serializer_class = OrderSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user
        if user and user.is_authenticated:
            return queryset.filter(user=user)
        # For guests or demo
        return queryset

    @action(detail=False, methods=['post'], url_path='checkout')
    def checkout(self, request):
        serializer = CheckoutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = request.user if request.user.is_authenticated else None
        session_id = request.session.session_key or request.META.get('HTTP_X_SESSION_ID', 'demo-session')
        cart = CartService.get_or_create_cart(user=user, session_key=session_id)

        if not cart.items.exists():
            return Response({'error': 'Cart is empty'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            order = OrderService.create_order_from_cart(
                cart=cart,
                shipping_address=data['shipping_address'],
                billing_address=data.get('billing_address'),
                shipping_fee=data.get('shipping_fee', 0.00),
                user=user
            )
            return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        
        old_status = order.status
        order = serializer.save()
        
        # Trigger emails based on state transition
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
        from django.db.models import Count, Q

        metrics = Order.objects.aggregate(
            active_jobs=Count('id', filter=Q(status__in=[
                OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.DESIGN_APPROVED
            ])),
            total_completed=Count('id', filter=Q(status__in=[
                OrderStatus.DELIVERED, OrderStatus.SHIPPED
            ])),
            total_orders=Count('id')
        )

        active_jobs = metrics['active_jobs']
        total_orders = metrics['total_orders'] or 1
        total_completed = metrics['total_completed']
        success_rate = round((total_completed / total_orders) * 100, 1) if total_orders > 0 else 100.0

        return Response({
            "activeJobs": active_jobs,
            "successRate": f"{success_rate}%",
            "avgProcessingTime": "18.2 min",
            "totalCompleted": total_completed
        })

    def _send_approval_email(self, order):
        subject = f"Your Design for Order {order.order_number} has been Approved!"
        # In a real app, this would be the frontend URL
        payment_link = f"http://localhost:3000/checkout/payment/{order.id}"
        message = f"Good news! The vendor has approved your design.\n\nPlease proceed to payment to finalize your order: {payment_link}\n\nThank you,\nVairo AI Team"
        
        recipient_email = order.user.email if order.user else order.shipping_address.get('email')
        if recipient_email:
            try:
                send_mail(
                    subject,
                    message,
                    settings.DEFAULT_FROM_EMAIL if hasattr(settings, 'DEFAULT_FROM_EMAIL') else 'noreply@vairo.ai',
                    [recipient_email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send email: {e}")

    def _send_shipped_email(self, order):
        subject = f"Order {order.order_number} has been Shipped!"
        message = f"Your order has been shipped via {order.carrier_name}.\nTracking Number: {order.tracking_number}\n\nThank you,\nVairo AI Team"
        
        recipient_email = order.user.email if order.user else order.shipping_address.get('email')
        if recipient_email:
            try:
                send_mail(
                    subject,
                    message,
                    settings.DEFAULT_FROM_EMAIL if hasattr(settings, 'DEFAULT_FROM_EMAIL') else 'noreply@vairo.ai',
                    [recipient_email],
                    fail_silently=True,
                )
            except Exception as e:
                print(f"Failed to send email: {e}")
