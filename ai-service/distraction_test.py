
import cv2
import time
import mediapipe as mp

from utils.eye_detection import create_face_landmarker
from utils.head_pose import detect_head_pose
from utils.distraction import DistractionDetector


def main():
    print("Starting Driver Distraction Detection...")

    landmarker = create_face_landmarker()
    detector = DistractionDetector()
    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("ERROR: Cannot access webcam.")
        landmarker.close()
        return

    print("Distraction detection started!")
    print("Keep your head straight during calibration.")
    print("Press Q to exit.")

    start_time = time.monotonic()

    try:
        while True:
            success, frame = camera.read()

            if not success:
                print("Unable to read camera frame.")
                break

            timestamp_ms = int(
                (time.monotonic() - start_time) * 1000
            )

            rgb_frame = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            mp_image = mp.Image(
                image_format=mp.ImageFormat.SRGB,
                data=rgb_frame
            )

            result = landmarker.detect_for_video(
                mp_image,
                timestamp_ms
            )

            if result.face_landmarks:
                landmarks = result.face_landmarks[0]

                pose = detect_head_pose(frame, landmarks)

                is_distracted = detector.check_distraction(pose)

                if pose is not None:

                    if not detector.calibrated:
                        elapsed = (
                            time.monotonic()
                            - detector.calibration_started
                        )

                        print(
                            f"Calibration: {elapsed:.1f}/3.0 seconds | "
                            f"Samples: {len(detector.calibration_yaw)}",
                            end="\r",
                            flush=True
                        )

                    else:
                        print(
                            f"Yaw: {pose['yaw']:.2f} | "
                            f"Pitch: {pose['pitch']:.2f} | "
                            f"Roll: {pose['roll']:.2f}"
                        )

                    cv2.putText(
                        frame,
                        f"Yaw: {pose['yaw']:.1f}",
                        (20, 40),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

                    cv2.putText(
                        frame,
                        f"Pitch: {pose['pitch']:.1f}",
                        (20, 75),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

                    if not detector.calibrated:
                        status = "Calibrating..."
                        color = (0, 255, 255)

                    elif is_distracted:
                        status = "DISTRACTION ALERT!"
                        color = (0, 0, 255)

                    else:
                        status = "Attention Monitoring Active"
                        color = (0, 255, 0)

                    cv2.putText(
                        frame,
                        status,
                        (20, 125),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        color,
                        2
                    )

                else:
                    cv2.putText(
                        frame,
                        "Head Pose Unavailable",
                        (20, 40),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 0, 255),
                        2
                    )

            else:
                detector.away_since = None

                cv2.putText(
                    frame,
                    "No Face Detected",
                    (20, 40),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.7,
                    (0, 0, 255),
                    2
                )

            cv2.imshow(
                "Driver Distraction Detection",
                frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:
        camera.release()
        landmarker.close()
        cv2.destroyAllWindows()

        print("\nDistraction detection stopped.")


if __name__ == "__main__":
    main()
