import redis.asyncio as redis
import json
from typing import Dict, Set
from ..config import settings

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, Set[str]] = {}  # document_id -> set of session_ids
        self.redis_client = None
    
    async def connect_redis(self):
        self.redis_client = await redis.from_url(settings.REDIS_URL, encoding="utf-8", decode_responses=True)
    
    async def disconnect_redis(self):
        if self.redis_client:
            await self.redis_client.close()
    
    def connect(self, document_id: int, session_id: str):
        if document_id not in self.active_connections:
            self.active_connections[document_id] = set()
        self.active_connections[document_id].add(session_id)
    
    def disconnect(self, document_id: int, session_id: str):
        if document_id in self.active_connections:
            self.active_connections[document_id].discard(session_id)
            if not self.active_connections[document_id]:
                del self.active_connections[document_id]
    
    def get_active_users(self, document_id: int) -> int:
        return len(self.active_connections.get(document_id, set()))
    
    async def save_cursor_position(self, document_id: int, user_id: int, position: dict):
        if self.redis_client:
            key = f"cursor:{document_id}:{user_id}"
            await self.redis_client.setex(key, 300, json.dumps(position))  # Expire in 5 minutes
    
    async def get_cursor_positions(self, document_id: int) -> Dict:
        if not self.redis_client:
            return {}
        
        pattern = f"cursor:{document_id}:*"
        cursors = {}
        async for key in self.redis_client.scan_iter(match=pattern):
            user_id = key.split(":")[-1]
            position = await self.redis_client.get(key)
            if position:
                cursors[user_id] = json.loads(position)
        return cursors

manager = ConnectionManager()
