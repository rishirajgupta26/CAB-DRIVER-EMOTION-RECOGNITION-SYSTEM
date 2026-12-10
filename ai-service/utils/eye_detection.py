
import cv2
import mediapipe as mp
import urllib.request
from pathlib import Path

from utils.drowsiness import (
    calculate_average_ear,
    DrowsinessDetector
)

MODEL_DIR = Path(__file__).resolve().parent.parent / "models"
MODEL_DIR.mkdir(exist_ok=True)

MODEL_PATH = MODEL_DIR / "face_landmarker.task"

MODEL_URL = (
    "https://storage.googleapis.com/mediapipe-models/"
    "face_landmarker/face_landmarker/float16/1/"
    "face_landmarker.task"
)


def download_model():
    if not MODEL_PATH.exists():
        print("Downloading MediaPipe face model...")
        urllib.request.urlretrieve(MODEL_URL, MODEL_PATH)
        print("Face model downloaded successfully!")


def create_face_landmarker():
    download_model()

    BaseOptions = mp.tasks.BaseOptions
    FaceLandmarker = mp.tasks.vision.FaceLandmarker
    FaceLandmarkerOptions = mp.tasks.vision.FaceLandmarkerOptions
    RunningMode = mp.tasks.vision.RunningMode

    options = FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=str(MODEL_PATH)),
        running_mode=RunningMode.VIDEO,
        num_faces=1,
        output_face_blendshapes=False,
        output_facial_transformation_matrixes=False,
    )

    return FaceLandmarker.create_from_options(options)



def detect_eyes(frame, landmarker, timestamp_ms, drowsiness_detector):
    rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    mp_image = mp.Image(
        image_format=mp.ImageFormat.SRGB,
        data=rgb_frame
    )

    result = landmarker.detect_for_video(mp_image, timestamp_ms)

    if result.face_landmarks:
        landmarks = result.face_landmarks[0]
        height, width, _ = frame.shape

        left_eye_indices = [33, 160, 158, 133, 153, 144]
        right_eye_indices = [362, 385, 387, 263, 373, 380]

        for eye_indices in [left_eye_indices, right_eye_indices]:
            for index in eye_indices:
                x = int(landmarks[index].x * width)
                y = int(landmarks[index].y * height)
                cv2.circle(frame, (x, y), 3, (0, 255, 0), -1)

        ear = calculate_average_ear(landmarks)

        is_drowsy = drowsiness_detector.check_drowsiness(ear)

        cv2.putText(
            frame,
            f"EAR: {ear:.3f}",
            (20, 40),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.8,
            (0, 255, 0),
            2
        )

        if is_drowsy:
            cv2.putText(
                frame,
                "DROWSINESS ALERT!",
                (20, 100),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.9,
                (0, 0, 255),
                3
            )
        else:
            cv2.putText(
                frame,
                "Monitoring Active",
                (20, 100),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 255, 0),
                2
            )

        return frame, True, landmarks, ear, is_drowsy

    # Reset the timer when the face is not detected
    drowsiness_detector.closed_since = None

    cv2.putText(
        frame,
        "No Face Detected",
        (20, 40),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (0, 0, 255),
        2
    )

    return frame, False, None, None, False