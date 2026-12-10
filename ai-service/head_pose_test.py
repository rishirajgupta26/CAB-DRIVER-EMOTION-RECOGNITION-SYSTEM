
import cv2
import time

from utils.eye_detection import create_face_landmarker
from utils.head_pose import detect_head_pose


def main():
    print("Starting Head Pose Detection Test...")

    landmarker = create_face_landmarker()
    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("ERROR: Cannot access webcam.")
        landmarker.close()
        return

    print("Head pose detection started!")
    print("Move your head left, right, up and down.")
    print("Press Q to exit.")

    start_time = time.monotonic()

    try:
        while True:
            success, frame = camera.read()

            if not success:
                break

            timestamp_ms = int(
                (time.monotonic() - start_time) * 1000
            )

            rgb_frame = cv2.cvtColor(
                frame,
                cv2.COLOR_BGR2RGB
            )

            mp_image = __import__("mediapipe").Image(
                image_format=__import__("mediapipe").ImageFormat.SRGB,
                data=rgb_frame
            )

            result = landmarker.detect_for_video(
                mp_image,
                timestamp_ms
            )

            if result.face_landmarks:
                landmarks = result.face_landmarks[0]

                pose = detect_head_pose(frame, landmarks)

                if pose is not None:
                    pitch = pose["pitch"]
                    yaw = pose["yaw"]
                    roll = pose["roll"]

                    cv2.putText(
                        frame,
                        f"Pitch: {pitch:.2f}",
                        (20, 40),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

                    cv2.putText(
                        frame,
                        f"Yaw: {yaw:.2f}",
                        (20, 75),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

                    cv2.putText(
                        frame,
                        f"Roll: {roll:.2f}",
                        (20, 110),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.7,
                        (0, 255, 0),
                        2
                    )

            cv2.imshow("Head Pose Detection Test", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:
        camera.release()
        landmarker.close()
        cv2.destroyAllWindows()

        print("Head pose test stopped.")


if __name__ == "__main__":
    main()
