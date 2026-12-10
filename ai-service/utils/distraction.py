
import time
import statistics

YAW_DEVIATION_THRESHOLD = 20.0
PITCH_DEVIATION_THRESHOLD = 20.0

CALIBRATION_DURATION = 3.0
DISTRACTION_DURATION = 2.0


def angle_difference(angle, reference):
    return (angle - reference + 180) % 360 - 180


class DistractionDetector:
    def __init__(self):
        self.away_since = None

        self.calibration_started = None
        self.calibration_yaw = []
        self.calibration_pitch = []

        self.neutral_yaw = None
        self.neutral_pitch = None

        self.calibrated = False

    def check_distraction(self, pose):
        if pose is None:
            self.away_since = None
            return False

        current_time = time.monotonic()

        yaw = pose["yaw"]
        pitch = pose["pitch"]

        # Start automatic calibration
        if not self.calibrated:

            if self.calibration_started is None:
                self.calibration_started = current_time
                print("Keep your head straight for calibration...")

            self.calibration_yaw.append(yaw)
            self.calibration_pitch.append(pitch)

            elapsed = current_time - self.calibration_started

            if elapsed >= CALIBRATION_DURATION:
                self.neutral_yaw = statistics.mean(
                    self.calibration_yaw
                )

                self.neutral_pitch = statistics.mean(
                    self.calibration_pitch
                )

                self.calibrated = True

                print("Head position calibrated successfully!")
                print(f"Neutral Yaw: {self.neutral_yaw:.2f}")
                print(f"Neutral Pitch: {self.neutral_pitch:.2f}")
                with open("calibration.txt", "w") as file:
                 file.write(f"Neutral Yaw: {self.neutral_yaw:.2f}\n")
                 file.write(f"Neutral Pitch: {self.neutral_pitch:.2f}\n")

            return False

        # Compare movement against calibrated neutral position
        yaw_deviation = abs(
            angle_difference(yaw, self.neutral_yaw)
        )

        pitch_deviation = abs(
            angle_difference(pitch, self.neutral_pitch)
        )

        looking_away = (
            yaw_deviation > YAW_DEVIATION_THRESHOLD
            or pitch_deviation > PITCH_DEVIATION_THRESHOLD
        )

        if looking_away:
            if self.away_since is None:
                self.away_since = current_time

            duration = current_time - self.away_since

            if duration >= DISTRACTION_DURATION:
                return True

        else:
            self.away_since = None

        return False
