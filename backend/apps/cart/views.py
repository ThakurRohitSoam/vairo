from rest_framework import status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.core.exceptions import ValidationError

from apps.cart.models import Cart, CartItem, CartStatus
from apps.cart.services import CartService
from apps.cart.serializers import (
    CartSerializer,
    CartItemSerializer,
    AddCartItemSerializer
)


class CartViewSet(viewsets.ViewSet):
    """
    API ViewSet managing cart retrieval and clear operations.
    """
    permission_classes = [permissions.AllowAny]

    def _get_cart(self, request) -> Cart:
        session_key = request.headers.get('X-Session-Key') or request.session.session_key or ''
        if not session_key and not request.session.exists(request.session.session_key):
            request.session.create()
            session_key = request.session.session_key

        user = request.user if request.user.is_authenticated else None
        return CartService.get_or_create_cart(user=user, session_key=session_key)

    def list(self, request):
        """
        GET /api/v1/cart/
        """
        cart = self._get_cart(request)
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

    @action(detail=False, methods=['delete'], url_path='clear')
    def clear_cart(self, request):
        """
        DELETE /api/v1/cart/clear/
        """
        cart = self._get_cart(request)
        CartService.clear_cart(cart)
        cart.refresh_from_db()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class CartItemViewSet(viewsets.ViewSet):
    """
    API ViewSet managing CartItem creation, quantity updates, and removal.
    """
    permission_classes = [permissions.AllowAny]

    def _get_cart(self, request) -> Cart:
        session_key = request.headers.get('X-Session-Key') or request.session.session_key or ''
        if not session_key and not request.session.exists(request.session.session_key):
            request.session.create()
            session_key = request.session.session_key

        user = request.user if request.user.is_authenticated else None
        return CartService.get_or_create_cart(user=user, session_key=session_key)

    def create(self, request):
        """
        POST /api/v1/cart/items/
        """
        serializer = AddCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        cart = self._get_cart(request)
        try:
            item = CartService.add_item(
                cart=cart,
                product_id=data['product_id'],
                variant_id=data.get('variant_id'),
                design_id=data.get('design_id'),
                quantity=data.get('quantity', 1),
                options=data.get('options', {})
            )
            cart.refresh_from_db()
            return Response(CartSerializer(cart).data, status=status.HTTP_201_CREATED)
        except ValidationError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    def partial_update(self, request, pk=None):
        """
        PATCH /api/v1/cart/items/{id}/
        """
        cart = self._get_cart(request)
        try:
            item = CartItem.objects.get(id=pk, cart=cart)
        except CartItem.DoesNotExist:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)

        quantity = request.data.get('quantity')
        if quantity is None:
            return Response({"detail": "Field 'quantity' is required."}, status=status.HTTP_400_BAD_REQUEST)

        CartService.update_item(item, quantity=quantity)
        cart.refresh_from_db()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)

    def destroy(self, request, pk=None):
        """
        DELETE /api/v1/cart/items/{id}/
        """
        cart = self._get_cart(request)
        try:
            item = CartItem.objects.get(id=pk, cart=cart)
        except CartItem.DoesNotExist:
            return Response({"detail": "Cart item not found."}, status=status.HTTP_404_NOT_FOUND)

        CartService.remove_item(item)
        cart.refresh_from_db()
        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)
