import uuid
from django.utils import timezone
from .models import ShippingMethod, Shipment, ShipmentStatus


class ShipmentService:
    """
    Shipment workflow management and state machine.
    """

    @staticmethod
    def seed_default_methods():
        defaults = [
            {'name': 'Standard Ground Shipping', 'code': 'standard', 'base_cost': 5.99, 'estimated_days_min': 3, 'estimated_days_max': 5},
            {'name': 'Express 2-Day Air', 'code': 'express', 'base_cost': 14.99, 'estimated_days_min': 2, 'estimated_days_max': 2},
            {'name': 'Priority Overnight', 'code': 'overnight', 'base_cost': 29.99, 'estimated_days_min': 1, 'estimated_days_max': 1},
        ]
        for data in defaults:
            ShippingMethod.objects.get_or_create(
                code=data['code'],
                defaults=data
            )

    @staticmethod
    def create_shipment(order, method_code: str = 'standard') -> Shipment:
        ShipmentService.seed_default_methods()
        method = ShippingMethod.objects.filter(code=method_code, is_active=True).first()
        if not method:
            method = ShippingMethod.objects.filter(is_active=True).first()

        tracking = f"TRK-{uuid.uuid4().hex[:10].upper()}"
        shipment, _ = Shipment.objects.get_or_create(
            order=order,
            defaults={
                'shipping_method': method,
                'tracking_number': tracking,
                'carrier': 'FedEx',
                'status': ShipmentStatus.PENDING
            }
        )
        return shipment

    @staticmethod
    def transition_status(shipment: Shipment, new_status: str, tracking_number: str = None) -> Shipment:
        if tracking_number:
            shipment.tracking_number = tracking_number

        shipment.status = new_status
        if new_status in [ShipmentStatus.SHIPPED, ShipmentStatus.IN_TRANSIT] and not shipment.shipped_at:
            shipment.shipped_at = timezone.now()
        elif new_status == ShipmentStatus.DELIVERED and not shipment.delivered_at:
            shipment.delivered_at = timezone.now()

        shipment.save()
        return shipment
