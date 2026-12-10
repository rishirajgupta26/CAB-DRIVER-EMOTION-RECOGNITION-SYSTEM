
import cv2
import numpy as np


def detect_head_pose(frame, landmarks):
    height, width, _ = frame.shape

    # Selected 2D facial landmark positions
    landmark_indices = [1, 152, 33, 263, 61, 291]

    image_points = np.array([
        (
            landmarks[index].x * width,
            landmarks[index].y * height
        )
        for index in landmark_indices
    ], dtype=np.float64)

    # Approximate 3D facial reference points
    model_points = np.array([
        (0.0, 0.0, 0.0),          # Nose tip
        (0.0, -63.6, -12.5),      # Chin
        (-43.3, 32.7, -26.0),     # Left eye
        (43.3, 32.7, -26.0),      # Right eye
        (-28.9, -28.9, -24.1),    # Left mouth corner
        (28.9, -28.9, -24.1)      # Right mouth corner
    ], dtype=np.float64)

    focal_length = width

    camera_matrix = np.array([
        [focal_length, 0, width / 2],
        [0, focal_length, height / 2],
        [0, 0, 1]
    ], dtype=np.float64)

    distortion_coefficients = np.zeros((4, 1))

    success, rotation_vector, translation_vector = cv2.solvePnP(
        model_points,
        image_points,
        camera_matrix,
        distortion_coefficients,
        flags=cv2.SOLVEPNP_ITERATIVE
    )

    if not success:
        return None

    rotation_matrix, _ = cv2.Rodrigues(rotation_vector)

    angles = cv2.RQDecomp3x3(rotation_matrix)[0]

    pitch = angles[0]
    yaw = angles[1]
    roll = angles[2]

    return {
        "pitch": float(pitch),
        "yaw": float(yaw),
        "roll": float(roll)
    }

