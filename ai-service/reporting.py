
import os
import time
import threading
import httpx

BACKEND_URL = "http://127.0.0.1:5000"
MONITORING_INTERVAL = 5
EMOTION_INTERVAL = 10


def reporting_worker(stop_event, token):
    headers = {
        "Authorization": f"Bearer {token}"
    }

    last_monitoring_send = 0
    last_emotion_send = 0

    print("Backend reporting worker started.")

    with httpx.Client(timeout=5.0) as client:
        while not stop_event.is_set():
            current_time = time.monotonic()
            data = None

            try:
                from monitoring_state import monitoring_state
                data = monitoring_state.get_latest()

                if data["status"] == "running":
                    pose = data.get("head_pose")
                    face_detected = data.get("face_detected", False)

                    if data.get("drowsiness"):
                        eye_status = "drowsy"
                    elif face_detected:
                        eye_status = "normal"
                    else:
                        eye_status = "unknown"

                    if data.get("distraction"):
                        head_position = "looking_away"
                    elif face_detected and pose:
                        head_position = "forward"
                    else:
                        head_position = "unknown"

                    if current_time - last_monitoring_send >= MONITORING_INTERVAL:
                        monitoring_payload = {
                            "eye_status": eye_status,
                            "head_position": head_position,
                            "ear": data.get("ear"),
                            "drowsiness": data.get("drowsiness", False),
                            "distraction": data.get("distraction", False),
                            "pitch": pose.get("pitch") if pose else None,
                            "yaw": pose.get("yaw") if pose else None,
                            "roll": pose.get("roll") if pose else None
                        }

                        response = client.post(
                            f"{BACKEND_URL}/api/driver/monitoring",
                            json=monitoring_payload,
                            headers=headers
                        )
                        response.raise_for_status()

                        print("Monitoring data saved successfully.")
                        last_monitoring_send = current_time

                    emotion = data.get("emotion")

                    if (
                        emotion
                        and current_time - last_emotion_send >= EMOTION_INTERVAL
                    ):
                        emotion_payload = {
                            "emotion": emotion["emotion"],
                            "confidence": emotion["confidence"]
                        }

                        response = client.post(
                            f"{BACKEND_URL}/api/driver/emotions",
                            json=emotion_payload,
                            headers=headers
                        )
                        response.raise_for_status()

                        print("Emotion data saved successfully.")
                        last_emotion_send = current_time

            except Exception as error:
                print(f"Backend reporting error: {error}")

            stop_event.wait(1)

    print("Backend reporting worker stopped.")
