import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class NotificationConsumer(AsyncJsonWebsocketConsumer):
    """
    Authenticated WebSocket Consumer providing real-time notification updates isolated per user.
    """

    async def connect(self):
        self.user = self.scope.get('user')
        if not self.user or not self.user.is_authenticated:
            await self.close(code=4001)
            return

        self.group_name = f"user_{self.user.id}"

        # Join private user group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def receive_json(self, content):
        # Ping-pong heartbeat support
        if content.get('type') == 'ping':
            await self.send_json({'type': 'pong'})

    async def notification_message(self, event):
        """
        Handler for messages pushed from NotificationService group_send.
        """
        await self.send_json({
            'type': 'notification',
            'data': event['notification']
        })
