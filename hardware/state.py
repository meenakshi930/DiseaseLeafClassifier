"""Remembers the most recent scan so the web page can show a button press live.

The physical button (DeviceRunner) and the web page (Flask) run in different
threads. Both get the same LatestScan object: the button writes into it, the
web page reads from it. A lock keeps the two threads from clashing.
"""

import threading
import time


class LatestScan:
    def __init__(self):
        self._lock = threading.Lock()
        self._scan = None
        self._counter = 0

    def set(self, result, image_name="", latitude=None, longitude=None):
        """Store a new scan. Every scan gets a new, higher id."""
        with self._lock:
            self._counter += 1
            self._scan = {
                "id": self._counter,
                "result": result,
                "image_name": image_name,
                "latitude": latitude,
                "longitude": longitude,
                "time": time.strftime("%d %b %Y, %I:%M:%S %p"),
            }
            return self._scan["id"]

    def get(self):
        """The latest scan dict, or None if nothing was scanned yet."""
        with self._lock:
            return self._scan

    @property
    def last_id(self):
        with self._lock:
            return self._counter
