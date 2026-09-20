from django.db.models import Sum, Count, Avg, Q
from django.utils import timezone
from datetime import timedelta

from apps.accounts.models import User
from apps.orders.models import Order, OrderStatus
from apps.payments.models import Payment, PaymentStatus
from apps.catalog.models import Product
from apps.ai.models import AIJob, JobStatus
from apps.production.models import ProductionJob, ProductionJobStatus
from apps.cart.models import Cart


class AnalyticsService:
    """
    Aggregation engine providing administrative insights and metric summaries.
    """

    @classmethod
    def get_overview_metrics(cls) -> dict:
        total_orders = Order.objects.filter(is_active=True).count()
        paid_orders = Order.objects.filter(status__in=['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'], is_active=True).count()
        cancelled_orders = Order.objects.filter(status='CANCELLED', is_active=True).count()

        rev_agg = Payment.objects.filter(status=PaymentStatus.COMPLETED, is_active=True).aggregate(
            total_revenue=Sum('amount'),
            avg_order_value=Avg('amount')
        )
        total_revenue = float(rev_agg['total_revenue'] or 0.0)
        avg_order_value = float(rev_agg['avg_order_value'] or 0.0)

        total_customers = User.objects.filter(is_active=True).count()
        active_carts = Cart.objects.filter(is_active=True).count()
        ai_generations_count = AIJob.objects.filter(is_active=True).count()
        production_jobs_count = ProductionJob.objects.filter(is_active=True).count()

        return {
            'total_orders': total_orders,
            'paid_orders': paid_orders,
            'cancelled_orders': cancelled_orders,
            'total_revenue': total_revenue,
            'average_order_value': round(avg_order_value, 2),
            'total_customers': total_customers,
            'active_carts': active_carts,
            'ai_generations_count': ai_generations_count,
            'production_jobs_count': production_jobs_count,
            'generated_at': timezone.now().isoformat()
        }

    @classmethod
    def get_order_analytics(cls) -> dict:
        status_counts = Order.objects.filter(is_active=True).values('status').annotate(count=Count('id'))
        status_dict = {item['status']: item['count'] for item in status_counts}

        # 30 day recent order trend
        thirty_days_ago = timezone.now() - timedelta(days=30)
        recent_count = Order.objects.filter(created_at__gte=thirty_days_ago, is_active=True).count()

        return {
            'status_breakdown': status_dict,
            'orders_last_30_days': recent_count,
            'total_orders': Order.objects.filter(is_active=True).count()
        }

    @classmethod
    def get_revenue_analytics(cls) -> dict:
        completed_payments = Payment.objects.filter(status=PaymentStatus.COMPLETED, is_active=True)
        tot = completed_payments.aggregate(
            gross=Sum('amount'),
            avg=Avg('amount')
        )
        by_provider = completed_payments.values('provider').annotate(
            total=Sum('amount'),
            count=Count('id')
        )

        return {
            'gross_revenue': float(tot['gross'] or 0.0),
            'average_transaction_value': round(float(tot['avg'] or 0.0), 2),
            'revenue_by_provider': [
                {
                    'provider': item['provider'],
                    'total': float(item['total'] or 0.0),
                    'transaction_count': item['count']
                } for item in by_provider
            ]
        }

    @classmethod
    def get_product_analytics(cls) -> dict:
        total_products = Product.objects.filter(is_active=True).count()

        # Top sold products via order items
        top_products = Product.objects.filter(is_active=True).annotate(
            items_sold=Count('orderitem')
        ).order_by('-items_sold')[:10]

        return {
            'total_products': total_products,
            'top_products': [
                {
                    'id': str(p.id),
                    'name': p.name,
                    'items_sold': p.items_sold
                } for p in top_products
            ]
        }

    @classmethod
    def get_ai_analytics(cls) -> dict:
        total = AIJob.objects.filter(is_active=True).count()
        completed = AIJob.objects.filter(status=JobStatus.COMPLETED, is_active=True).count()
        failed = AIJob.objects.filter(status=JobStatus.FAILED, is_active=True).count()
        queued = AIJob.objects.filter(status=JobStatus.QUEUED, is_active=True).count()

        success_rate = round((completed / total * 100), 2) if total > 0 else 0.0

        return {
            'total_jobs': total,
            'completed_jobs': completed,
            'failed_jobs': failed,
            'queued_jobs': queued,
            'success_rate_percent': success_rate
        }

    @classmethod
    def get_production_analytics(cls) -> dict:
        total = ProductionJob.objects.filter(is_active=True).count()
        completed = ProductionJob.objects.filter(status=ProductionJobStatus.COMPLETED, is_active=True).count()
        failed = ProductionJob.objects.filter(status=ProductionJobStatus.FAILED, is_active=True).count()
        in_prod = ProductionJob.objects.filter(status=ProductionJobStatus.IN_PRODUCTION, is_active=True).count()

        status_counts = ProductionJob.objects.filter(is_active=True).values('status').annotate(count=Count('id'))

        return {
            'total_production_jobs': total,
            'completed_jobs': completed,
            'failed_jobs': failed,
            'in_production_jobs': in_prod,
            'status_breakdown': {item['status']: item['count'] for item in status_counts}
        }
