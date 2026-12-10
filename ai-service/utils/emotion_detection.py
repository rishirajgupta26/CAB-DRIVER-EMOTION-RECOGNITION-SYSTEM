import statistics
from collections import deque

from deepface import DeepFace


emotion_history = deque(maxlen=3)


def detect_emotion(frame):
    try:
        results = DeepFace.analyze(
            img_path=frame,
            actions=["emotion"],
            enforce_detection=False,
            silent=True
        )

        if not results:
            return None

        result = results[0]
        emotion_scores = result["emotion"]

        emotion_history.append(emotion_scores)

        average_scores = {
            emotion: statistics.mean(
                prediction[emotion]
                for prediction in emotion_history
            )
            for emotion in emotion_scores
        }

        dominant_emotion = max(
            average_scores,
            key=average_scores.get
        )

        return {
            "emotion": dominant_emotion,
            "confidence": float(
                average_scores[dominant_emotion]
            )
        }

    except Exception as error:
        print(f"Emotion detection error: {error}")
        return None