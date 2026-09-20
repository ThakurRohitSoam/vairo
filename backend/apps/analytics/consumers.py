import json
from channels.generic.websocket import AsyncWebsocketConsumer

class DashboardMetricsConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        # We will broadcast on the 'dashboard_metrics' group
        self.group_name = 'dashboard_metrics'

        # Join group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )

        await self.accept()
        
        # Send an initial connection success message
        await self.send(text_data=json.dumps({
            'type': 'connection_established',
            'message': 'Connected to dashboard metrics'
        }))

    async def disconnect(self, close_code):
        # Leave group
        await self.channel_layer.group_discard(
            self.group_name,
            self.channel_name
        )

    # Receive message from room group
    async def metrics_update(self, event):
        message = event['message']

        # Send message to WebSocket
        await self.send(text_data=json.dumps({
            'type': 'metrics_update',
            'message': message
        }))
