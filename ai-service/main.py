
import cv2
import time
import threading
import queue

from utils.eye_detection import (
    create_face_landmarker,
    detect_eyes
)

from utils.drowsiness import DrowsinessDetector
from utils.emotion_detection import detect_emotion
from utils.head_pose import detect_head_pose
from utils.distraction import DistractionDetector

from monitoring_state import monitoring_state


def emotion_worker(frame_queue, result_lock, shared_result, stop_event):
    while not stop_event.is_set():
        try:
            frame = frame_queue.get(timeout=0.2)
        except queue.Empty:
            continue

        if frame is None:
            break

        result = detect_emotion(frame)

        with result_lock:
            shared_result["emotion"] = result


def main():
    print("Initializing AI Driver Monitoring System...")

    landmarker = create_face_landmarker()
    drowsiness_detector = DrowsinessDetector()
    distraction_detector = DistractionDetector()

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("ERROR: Cannot access webcam.")
        landmarker.close()
        monitoring_state.update(status="camera_error")
        return

    frame_queue = queue.Queue(maxsize=1)
    result_lock = threading.Lock()
    shared_result = {"emotion": None}
    stop_event = threading.Event()

    emotion_thread = threading.Thread(
        target=emotion_worker,
        args=(frame_queue, result_lock, shared_result, stop_event),
        daemon=True
    )
    emotion_thread.start()

    monitoring_state.update(status="running")

    print("AI system started successfully!")
    print("All detection modules active.")
    print("Press Q to exit.")

    start_time = time.monotonic()
    last_emotion_request = 0

    try:
        while True:
            success, frame = camera.read()

            if not success:
                print("Unable to read camera frame.")
                break

            current_time = time.monotonic()
            timestamp_ms = int((current_time - start_time) * 1000)

            frame, face_detected, landmarks, ear, is_drowsy = detect_eyes(
                frame,
                landmarker,
                timestamp_ms,
                drowsiness_detector
            )

            pose = None
            is_distracted = False

            if face_detected and landmarks is not None:
                pose = detect_head_pose(frame, landmarks)

                # Print live head-pose values for debugging
                if pose is not None:
                    print(
                        f"Yaw: {pose['yaw']:.2f} | "
                        f"Pitch: {pose['pitch']:.2f} | "
                        f"Roll: {pose['roll']:.2f}",
                        flush=True
                    )

                is_distracted = distraction_detector.check_distraction(pose)

                if not distraction_detector.calibrated:
                    distraction_text = "Calibrating Head Position..."
                    distraction_color = (0, 255, 255)

                elif pose is None:
                    distraction_text = "Head Pose Unavailable"
                    distraction_color = (0, 255, 255)

                elif is_distracted:
                    distraction_text = "DISTRACTION ALERT!"
                    distraction_color = (0, 0, 255)

                else:
                    distraction_text = "Attention Monitoring Active"
                    distraction_color = (0, 255, 0)

            else:
                distraction_detector.away_since = None
                distraction_text = "Distraction: No Face Detected"
                distraction_color = (0, 0, 255)

            cv2.putText(
                frame,
                distraction_text,
                (20, 205),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                distraction_color,
                2
            )

            if (
                face_detected
                and current_time - last_emotion_request >= 2
                and frame_queue.empty()
            ):
                frame_queue.put(frame.copy())
                last_emotion_request = current_time

            with result_lock:
                emotion = shared_result["emotion"]

            if not face_detected:
                emotion_text = "Emotion: No face detected"
                emotion_color = (0, 0, 255)

            elif emotion:
                emotion_text = (
                    f"Emotion: {emotion['emotion']} "
                    f"({emotion['confidence']:.1f}%)"
                )
                emotion_color = (255, 255, 0)

            else:
                emotion_text = "Emotion: Detecting..."
                emotion_color = (0, 255, 255)

            cv2.putText(
                frame,
                emotion_text,
                (20, 165),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                emotion_color,
                2
            )

            # Publish latest AI results for FastAPI
            monitoring_state.update(
                face_detected=face_detected,
                ear=round(ear, 4) if ear is not None else None,
                drowsiness=is_drowsy,
                head_pose=pose,
                distraction=is_distracted,
                emotion=emotion
            )

            cv2.imshow("Cab Driver Monitoring System", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:
        stop_event.set()

        try:
            frame_queue.put_nowait(None)
        except queue.Full:
            pass

        camera.release()
        landmarker.close()
        cv2.destroyAllWindows()
        emotion_thread.join(timeout=1)

        monitoring_state.update(status="stopped")

        print("AI monitoring system stopped.")


if __name__ == "__main__":
    main()
