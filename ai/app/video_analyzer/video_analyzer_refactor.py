"""
영상 분석기 (Video Analyzer)

지정된 비디오 파일을 MediaPipe Holistic을 사용하여 분석하고,
면접 상황에서의 비언어적 표현(시선, 표정, 자세, 제스처 등)을
정량적으로 평가하여 점수를 산출합니다.

주요 기능:
1. 프레임 샘플링 및 해상도 조절을 통한 분석 속도 최적화
2. 영상 초반부를 이용한 동적 캘리브레이션으로 개인별 기준값 설정
3. 얼굴, 자세, 손 랜드마크를 기반으로 다양한 특징 추출
4. 통계치 계산 및 설정된 기준에 따른 점수화
"""

import cv2
import mediapipe as mp
import numpy as np
import time
from tqdm import tqdm

# --- 설정값 (CONFIG) ---
# 이 딕셔너리의 값들을 수정하여 분석 기준을 쉽게 조정할 수 있습니다.
CONFIG = {
    "VIDEO_PATH": "demo.mp4",  # 분석할 영상 파일 경로
    "TARGET_FPS": 10,  # 1초당 분석할 목표 프레임 수 (정확도와 속도의 트레이드오프)
    "RESIZE_WIDTH": 480,  # 분석 시 내부적으로 사용할 영상의 가로 해상도
    "CALIBRATION_FRAMES": 60,  # 초반 N개의 유효 프레임으로 사용자 기준값(baseline) 측정
    # 눈 깜빡임 및 긴 눈 감음 기준
    "EYE_AR_THRESH_RATIO": 0.8,  # 기준 EAR 대비 이 비율 이하로 떨어지면 눈 감은 것으로 판단
    "LONG_CLOSURE_SEC": 1,  # 이 시간(초) 이상 눈을 감고 있으면 '긴 눈 감음'으로 카운트
    # 미소 기준
    "SMILE_MOUTH_WIDTH_RATIO": 1.25,  # 기준 입 너비 대비 이 비율 이상으로 넓어지면 미소로 판단
    # 제스처 기준
    "FACE_TOUCH_DISTANCE": 0.2,  # 코와 손목 사이 거리가 이 값(비율) 미만이면 얼굴 터치로 판단
    # 점수화 가중치
    "GAZE_SCORE_STD": 80,  # 정면 응시 비율이 이 값(%) 이상이면 100점
    "SMILE_SCORE_STD": 10,  # 미소 시간 비율이 이 값(%) 이상이면 100점
    "MOVEMENT_SCORE_WEIGHT": 5,  # 손 움직임 총량에 곱해지는 가중치
    "FACE_TOUCH_PENALTY_WEIGHT": 2.5,  # 얼굴 터치 비율에 곱해지는 페널티 가중치
    "POSTURE_SCORE_WEIGHT": 10,  # 자세 변동성(표준편차)에 곱해지는 페널티 가중치
}


class VideoAnalyzer:
    """영상 분석의 모든 과정을 캡슐화하는 클래스"""

    def __init__(self, config):
        """분석기 초기화"""
        self.config = config
        self.mp_holistic = mp.solutions.holistic

        # 분석 결과를 저장할 딕셔너리
        self.metrics = {
            "face_detected_frames": 0,
            "pose_detected_frames": 0,
            "gaze_forward_frames": 0,
            "blink_counts": 0,
            "smiling_frames": 0,
            "long_closure_events": 0,
            "face_touching_frames": 0,
            "total_hand_movement": 0,
            "posture_stability_scores": [],
        }

        # 캘리브레이션 및 상태 변수
        self.calibration_data = {"mouth_width": [], "ear": []}
        self.baseline = {}
        self.is_blinking = False
        self.blink_frame_counter = 0
        self.eye_closed_start_time = None
        self.prev_left_hand_pos = None
        self.prev_right_hand_pos = None
        self.calibrated = False

    def _calculate_distance(self, a, b):
        """두 랜드마크 포인트 사이의 유클리드 거리를 계산합니다."""
        return np.linalg.norm(np.array(a) - np.array(b))

    def _process_face_landmarks(self, face_landmarks):
        """얼굴 랜드마크를 처리하여 시선, 눈, 입 관련 특징을 추출합니다."""
        face = face_landmarks.landmark

        # EAR (눈 종횡비) 및 입 너비 계산
        left_eye_top = (face[159].x, face[159].y)
        left_eye_bottom = (face[145].x, face[145].y)
        left_eye_left = (face[33].x, face[33].y)
        left_eye_right = (face[133].x, face[133].y)
        ear = self._calculate_distance(
            left_eye_top, left_eye_bottom
        ) / self._calculate_distance(left_eye_left, left_eye_right)

        left_mouth_corner = (face[61].x, face[61].y)
        right_mouth_corner = (face[291].x, face[291].y)
        mouth_width = self._calculate_distance(left_mouth_corner, right_mouth_corner)

        if not self.calibrated:
            # 캘리브레이션 데이터 수집
            if len(self.calibration_data["ear"]) < self.config["CALIBRATION_FRAMES"]:
                self.calibration_data["ear"].append(ear)
                self.calibration_data["mouth_width"].append(mouth_width)
                return  # 데이터만 수집하고 분석은 건너뜀
            else:
                # 캘리브레이션 완료: 기준값 계산
                self.baseline["ear"] = np.mean(self.calibration_data["ear"])
                self.baseline["mouth_width"] = np.mean(
                    self.calibration_data["mouth_width"]
                )
                self.calibrated = (
                    True  # 플래그를 True로 변경하여 다시는 이 로직을 타지 않도록 함
                )
                print(
                    f"\n[캘리브레이션 완료] 기준 입 너비: {self.baseline['mouth_width']:.3f}, 기준 EAR: {self.baseline['ear']:.3f}"
                )

        # 캘리브레이션이 완료된 후에만 아래 분석 로직 실행
        if self.calibrated:
            # 정면 응시
            nose_tip = (face[1].x, face[1].y)
            eye_center = (
                (face[144].x + face[373].x) / 2,
                (face[144].y + face[373].y) / 2,
            )
            if abs(nose_tip[0] - eye_center[0]) < self.baseline["mouth_width"] * 0.2:
                self.metrics["gaze_forward_frames"] += 1

            # 눈 깜빡임 및 긴 눈 감음
            is_eye_closed_now = ear < self.baseline["ear"] * self.config["EYE_AR_THRESH_RATIO"]

            if is_eye_closed_now:
                # 눈이 감겨 있으면 프레임 카운터를 증가시킴
                self.blink_frame_counter += 1
            else: # 눈을 뜬 상태
                # 이전에 눈이 감겨 있었다면, 얼마나 길게 감았는지 판단
                if self.blink_frame_counter > 0:
                    
                    # '긴 눈 감음'에 해당하는지 프레임 수로 판단
                    # (TARGET_FPS * 시간)으로 초를 프레임으로 변환
                    long_closure_frames = self.config["TARGET_FPS"] * self.config["LONG_CLOSURE_SEC"]

                    if self.blink_frame_counter >= long_closure_frames:
                        self.metrics["long_closure_events"] += 1
                    # 너무 짧은 노이즈(1프레임)는 무시하고, 그 외는 일반 깜빡임으로 카운트
                    elif self.blink_frame_counter > 1:
                        self.metrics["blink_counts"] += 1
                
                # 눈을 떴으므로 카운터 초기화
                self.blink_frame_counter = 0

            # 미소
            if (
                mouth_width
                > self.baseline["mouth_width"] * self.config["SMILE_MOUTH_WIDTH_RATIO"]
            ):
                self.metrics["smiling_frames"] += 1

    def _process_pose_landmarks(self, results):
        """자세 랜드마크를 처리하여 자세 안정성 및 제스처를 분석합니다."""
        pose = results.pose_landmarks.landmark

        # 1. 자세 안정성 (어깨선 기울기)
        left_shoulder = (pose[11].x, pose[11].y)
        right_shoulder = (pose[12].x, pose[12].y)
        shoulder_angle = np.degrees(
            np.arctan2(
                right_shoulder[1] - left_shoulder[1],
                right_shoulder[0] - left_shoulder[0],
            )
        )
        self.metrics["posture_stability_scores"].append(abs(shoulder_angle))

        # 2. 제스처 분석
        # 얼굴 터치
        if results.face_landmarks and (
            results.left_hand_landmarks or results.right_hand_landmarks
        ):
            nose_tip = np.array(
                [
                    results.face_landmarks.landmark[1].x,
                    results.face_landmarks.landmark[1].y,
                ]
            )
            if results.left_hand_landmarks:
                left_wrist = np.array([pose[15].x, pose[15].y])
                if (
                    self._calculate_distance(nose_tip, left_wrist)
                    < self.config["FACE_TOUCH_DISTANCE"]
                ):
                    self.metrics["face_touching_frames"] += 1
            if results.right_hand_landmarks:
                right_wrist = np.array([pose[16].x, pose[16].y])
                if (
                    self._calculate_distance(nose_tip, right_wrist)
                    < self.config["FACE_TOUCH_DISTANCE"]
                ):
                    self.metrics["face_touching_frames"] += 1

        # 손 움직임 총량
        # 왼손
        if results.left_hand_landmarks:
            pos = np.array([pose[15].x, pose[15].y])
            if self.prev_left_hand_pos is not None:
                self.metrics["total_hand_movement"] += self._calculate_distance(
                    self.prev_left_hand_pos, pos
                )
            self.prev_left_hand_pos = pos
        else:
            self.prev_left_hand_pos = None
        # 오른손
        if results.right_hand_landmarks:
            pos = np.array([pose[16].x, pose[16].y])
            if self.prev_right_hand_pos is not None:
                self.metrics["total_hand_movement"] += self._calculate_distance(
                    self.prev_right_hand_pos, pos
                )
            self.prev_right_hand_pos = pos
        else:
            self.prev_right_hand_pos = None

    def run_analysis(self):
        """비디오를 프레임별로 읽고 전체 분석을 실행합니다."""
        cap = cv2.VideoCapture(self.config["VIDEO_PATH"])
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        video_fps = cap.get(cv2.CAP_PROP_FPS)
        skip_frames = (
            int(video_fps / self.config["TARGET_FPS"])
            if self.config["TARGET_FPS"] > 0
            else 1
        )

        with self.mp_holistic.Holistic(
            min_detection_confidence=0.5, min_tracking_confidence=0.5
        ) as holistic:
            for frame_idx in tqdm(range(total_frames), desc="영상 분석 중"):
                if frame_idx % skip_frames != 0:
                    cap.grab()
                    continue

                success, image = cap.read()
                if not success:
                    break

                # 해상도 조절
                h, w, _ = image.shape
                ratio = h / w
                new_h = int(self.config["RESIZE_WIDTH"] * ratio)
                image = cv2.resize(image, (self.config["RESIZE_WIDTH"], new_h))

                # 분석
                results = holistic.process(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))

                if results.face_landmarks:
                    self.metrics["face_detected_frames"] += 1
                    self._process_face_landmarks(results.face_landmarks)

                if results.pose_landmarks:
                    self.metrics["pose_detected_frames"] += 1
                    self._process_pose_landmarks(results)

            # 캘리브레이션 최종값 계산
            if len(self.calibration_data["ear"]) > 0:
                self.baseline["ear"] = np.mean(self.calibration_data["ear"])
                self.baseline["mouth_width"] = np.mean(
                    self.calibration_data["mouth_width"]
                )
                print(
                    f"\n[캘리브레이션 완료] 기준 입 너비: {self.baseline['mouth_width']:.3f}, 기준 EAR: {self.baseline['ear']:.3f}"
                )

        cap.release()
        return self.get_report(total_frames, video_fps)

    def get_report(self, total_frames, video_fps):
        """분석된 데이터를 바탕으로 최종 리포트를 생성합니다."""
        effective_frames = max(
            1, self.metrics["face_detected_frames"] - self.config["CALIBRATION_FRAMES"]
        )
        effective_duration_sec = effective_frames / self.config["TARGET_FPS"]

        # 1. 통계치 계산
        stats = {}
        stats["gaze_forward_ratio"] = (
            self.metrics["gaze_forward_frames"] / effective_frames
        ) * 100
        stats["blinks_per_minute"] = (
            (self.metrics["blink_counts"] / effective_duration_sec) * 60
            if effective_duration_sec > 0
            else 0
        )
        stats["smiling_ratio"] = (
            self.metrics["smiling_frames"] / effective_frames
        ) * 100
        stats["face_touch_ratio"] = (
            self.metrics["face_touching_frames"]
            / max(1, self.metrics["pose_detected_frames"])
        ) * 100
        stats["posture_stability_std"] = (
            np.std(self.metrics["posture_stability_scores"])
            if self.metrics["posture_stability_scores"]
            else 0
        )

        # 2. 점수화 로직
        scores = {}
        scores["gaze_score"] = min(
            100, (stats["gaze_forward_ratio"] / self.config["GAZE_SCORE_STD"]) * 100
        )

        # 이상적인 범위 점수화 함수
        def to_score_range(value, ideal_min, ideal_max):
            if ideal_min <= value <= ideal_max:
                return 100
            elif value < ideal_min:
                return max(0, 100 * (value / ideal_min))
            else:
                return max(0, 100 * (1 - (value - ideal_max) / value))

        scores["blink_score"] = to_score_range(stats["blinks_per_minute"], 10, 30)
        scores["eye_habit_penalty"] = self.metrics["long_closure_events"] * 10
        scores["final_gaze_score"] = max(
            0, scores["gaze_score"] - scores["eye_habit_penalty"]
        )

        scores["smile_score"] = min(
            100, (stats["smiling_ratio"] / self.config["SMILE_SCORE_STD"]) * 100
        )

        scores["movement_score"] = min(
            100,
            self.metrics["total_hand_movement"] * self.config["MOVEMENT_SCORE_WEIGHT"],
        )
        scores["penalty_score"] = (
            stats["face_touch_ratio"] * self.config["FACE_TOUCH_PENALTY_WEIGHT"]
        )
        scores["gesture_score"] = max(
            0, scores["movement_score"] - scores["penalty_score"]
        )

        scores["posture_score"] = max(
            0,
            100 - stats["posture_stability_std"] * self.config["POSTURE_SCORE_WEIGHT"],
        )

        # 3. 리포트 출력
        report = f"""
--- AI 면접 분석 결과 ---
[시선 및 눈 움직임]
정면 응시 비율: {stats['gaze_forward_ratio']:.2f}% (기본 점수: {scores['gaze_score']:.0f}점)
분당 눈 깜빡임: {stats['blinks_per_minute']:.2f}회 (점수: {scores['blink_score']:.0f}점)
긴 눈 감음 횟수: {self.metrics['long_closure_events']}회 (습관 페널티: -{scores['eye_habit_penalty']:.0f}점)
최종 시선 처리 점수: {scores['final_gaze_score']:.0f}점

[표정 분석]
미소 시간 비율: {stats['smiling_ratio']:.2f}% (점수: {scores['smile_score']:.0f}점)

[제스처 및 자세 분석]
손 움직임 총량: {self.metrics['total_hand_movement']:.2f} (기본 점수: {scores['movement_score']:.0f}점)
불필요한 얼굴 터치 비율: {stats['face_touch_ratio']:.2f}% (페널티: -{scores['penalty_score']:.0f}점)
최종 제스처 점수: {scores['gesture_score']:.0f}점
자세 안정도 (변동성): {stats['posture_stability_std']:.2f} (점수: {scores['posture_score']:.0f}점)
------------------------------------
"""
        return report


# --- 3. 스크립트 실행 부분 ---
if __name__ == "__main__":
    analyzer = VideoAnalyzer(CONFIG)
    final_report = analyzer.run_analysis()
    print(final_report)
