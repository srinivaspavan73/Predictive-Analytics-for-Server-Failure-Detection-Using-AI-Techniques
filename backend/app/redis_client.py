import json
import redis
from app.config import settings

class InMemoryRedisFallback:
    """
    Fallback class mimicking basic Redis GET/SET and Publish commands
    if no Redis server is available.
    """
    def __init__(self):
        self.cache = {}
        print("In-Memory Redis Mock initialized.")

    def set(self, name, value, ex=None, px=None, nx=False, xx=False):
        self.cache[name] = value
        return True

    def get(self, name):
        return self.cache.get(name)

    def delete(self, *names):
        count = 0
        for name in names:
            if name in self.cache:
                del self.cache[name]
                count += 1
        return count

    def publish(self, channel, message):
        # Silent mock pub/sub
        return 0

    def ping(self):
        return True

# Initialize client
redis_client = None
try:
    redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    redis_client.ping()
    print("Redis connected successfully.")
except Exception as e:
    print(f"Redis Connection failed: {e}. Using local in-memory Redis fallback.")
    redis_client = InMemoryRedisFallback()
