
import math
import time

EAR_THRESHOLD = 0.25
CLOSED_EYE_DURATION = 1.5


def calculate_ear(landmarks, eye_indices):
    points = [
        (landmarks[i].x, landmarks[i].y)
        for i in eye_indices
    ]

    p1, p2, p3, p4, p5, p6 = points

    vertical_1 = math.dist(p2, p6)
    vertical_2 = math.dist(p3, p5)
    horizontal = math.dist(p1, p4)

    if horizontal == 0:
        return 0.0

    return (vertical_1 + vertical_2) / (2.0 * horizontal)


def calculate_average_ear(landmarks):
    left_eye = [33, 160, 158, 133, 153, 144]
    right_eye = [362, 385, 387, 263, 373, 380]

    left_ear = calculate_ear(landmarks, left_eye)
    right_ear = calculate_ear(landmarks, right_eye)

    return (left_ear + right_ear) / 2.0


class DrowsinessDetector:
    def __init__(self):
        self.closed_since = None

    def check_drowsiness(self, ear):
        current_time = time.monotonic()

        if ear < EAR_THRESHOLD:
            if self.closed_since is None:
                self.closed_since = current_time

            closed_duration = current_time - self.closed_since

            if closed_duration >= CLOSED_EYE_DURATION:
                return True

        else:
            self.closed_since = None

        return False
