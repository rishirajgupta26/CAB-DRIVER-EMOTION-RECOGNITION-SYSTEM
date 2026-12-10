import cv2
import time

from utils.emotion_detection import detect_emotion


def main():
    print("Starting Emotion Detection...")

    camera = cv2.VideoCapture(0)

    if not camera.isOpened():
        print("ERROR: Cannot access webcam.")
        return

    print("Emotion detection started!")
    print("Press Q to exit.")

    last_detection_time = 0
    emotion_result = None

    try:
        while True:
            success, frame = camera.read()

            if not success:
                print("Unable to read camera frame.")
                break

            current_time = time.monotonic()

            # Run emotion detection every 2 seconds
            if current_time - last_detection_time >= 2:
                emotion_result = detect_emotion(frame)
                last_detection_time = current_time

                if emotion_result:
                    print(
                        f"Emotion: {emotion_result['emotion']} | "
                        f"Confidence: {emotion_result['confidence']:.2f}%"
                    )
                else:
                    print("No emotion detected.")

            if emotion_result:
                text = (
                    f"{emotion_result['emotion']} "
                    f"({emotion_result['confidence']:.1f}%)"
                )
                color = (0, 255, 0)
            else:
                text = "Detecting emotion..."
                color = (0, 255, 255)

            cv2.putText(
                frame,
                text,
                (20, 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.8,
                color,
                2
            )

            cv2.imshow("Driver Emotion Detection", frame)

            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    finally:
        camera.release()
        cv2.destroyAllWindows()
        print("Emotion detection stopped.")


if __name__ == "__main__":
    main()