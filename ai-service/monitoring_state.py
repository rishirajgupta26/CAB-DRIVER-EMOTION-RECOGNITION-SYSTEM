import threading
from datetime import datetime, timezone


class MonitoringState:
    def __init__(self):
        self.lock = threading.Lock()

        self.data = {
            "face_detected": False,
            "ear": None,
            "drowsiness": False,
            "head_pose": None,
            "distraction": False,
            "emotion": None,
            "status": "stopped",
            "timestamp": None
        }

    def update(self, **values):
        with self.lock:
            self.data.update(values)
            self.data["timestamp"] = datetime.now(
                timezone.utc
            ).isoformat()

    def get_latest(self):
        with self.lock:
            return self.data.copy()


monitoring_state = MonitoringState()