import time
import random
import threading
import asyncio
from typing import List, Optional


class ApiKeyRecord:
    def __init__(self, key: str):
        self.key = key
        self.fail_count = 0
        self.cooldown_until = 0.0  # epoch seconds

    def is_available(self) -> bool:
        return time.time() >= self.cooldown_until


class ApiKeyPool:
    """동기 코드용 키 풀. 스레드 락 기반."""

    def __init__(self, keys: List[str], base_cooldown_sec: int = 1800):
        self.records = [ApiKeyRecord(k.strip()) for k in keys if k and k.strip()]
        if not self.records:
            raise RuntimeError("GEMINI_API_KEYS가 비어있습니다.")
        self.base_cooldown_sec = base_cooldown_sec
        self._idx = 0
        self._lock = threading.Lock()

    def get_key(self) -> Optional[str]:
        with self._lock:
            for _ in range(len(self.records)):
                rec = self.records[self._idx]
                self._idx = (self._idx + 1) % len(self.records)
                if rec.is_available():
                    return rec.key
            return None

    def mark_quota_error(self, key: str):
        with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count += 1
                    rec.cooldown_until = time.time() + self.base_cooldown_sec
                    break

    def mark_transient_error(self, key: str):
        with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count += 1
                    cooldown = min(600, 2 ** min(rec.fail_count, 6))
                    rec.cooldown_until = max(rec.cooldown_until, time.time() + cooldown)
                    break

    def mark_success(self, key: str):
        with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count = 0
                    rec.cooldown_until = 0.0
                    break


class AsyncApiKeyPool:
    """비동기 코드용 키 풀. asyncio.Lock 기반."""

    def __init__(self, keys: List[str], base_cooldown_sec: int = 1800):
        self.records = [ApiKeyRecord(k.strip()) for k in keys if k and k.strip()]
        if not self.records:
            raise RuntimeError("GEMINI_API_KEYS가 비어있습니다.")
        self.base_cooldown_sec = base_cooldown_sec
        self._idx = 0
        self._lock = asyncio.Lock()

    async def get_key(self) -> Optional[str]:
        async with self._lock:
            for _ in range(len(self.records)):
                rec = self.records[self._idx]
                self._idx = (self._idx + 1) % len(self.records)
                if rec.is_available():
                    return rec.key
            return None

    async def mark_quota_error(self, key: str):
        async with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count += 1
                    rec.cooldown_until = time.time() + self.base_cooldown_sec
                    break

    async def mark_transient_error(self, key: str):
        async with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count += 1
                    cooldown = min(600, 2 ** min(rec.fail_count, 6))
                    rec.cooldown_until = max(rec.cooldown_until, time.time() + cooldown)
                    break

    async def mark_success(self, key: str):
        async with self._lock:
            for rec in self.records:
                if rec.key == key:
                    rec.fail_count = 0
                    rec.cooldown_until = 0.0
                    break


