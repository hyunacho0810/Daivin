import cv2
import mediapipe as mp
import numpy as np
import time
from tqdm import tqdm


# --- 1. 헬퍼 함수 (이전과 동일) ---
def calculate_distance(a, b):
    return np.linalg.norm(np.array(a) - np.array(b))


# --- 2. 메인 분석 스크립트 ---

mp_holistic = mp.solutions.holistic
VIDEO_PATH = "demo.mp4"
cap = cv2.VideoCapture(VIDEO_PATH)

# --- 설정값 ---
TARGET_FPS = 10  # 👈 눈 깜빡임 감지를 위해 FPS를 10 이상으로 높이는 것을 추천
RESIZE_WIDTH = 480
CALIBRATION_FRAMES = 60  # 초반 50 프레임으로 기준값 측정

# 영상 정보
total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
video_fps = cap.get(cv2.CAP_PROP_FPS)
skip_frames = int(video_fps / TARGET_FPS) if TARGET_FPS > 0 else 1

# --- 데이터 누적 변수 ---
# [해결책 1] 유효 프레임 카운트 추가
face_detected_frames = 0
pose_detected_frames = 0
# (나머지 변수들은 이전과 동일)
gaze_forward_frames, blink_counts, smiling_frames, hand_gesture_frames = 0, 0, 0, 0
posture_stability_scores = []
is_blinking = False

# --- [해결책 2] 캘리브레이션 변수 ---
baseline_mouth_width = 0
baseline_ear = 0
calibration_count = 0

# --- 제스처 고도화 분석을 위한 변수 추가 ---
face_touching_frames = 0
total_hand_movement = 0
prev_left_hand_pos = None
prev_right_hand_pos = None

# 긴 눈 감음 감지를 위한 변수 추가
long_closure_events = 0
eye_closed_start_time = None
LONG_CLOSURE_THRESHOLD_SEC = 0.5 # 0.5초 이상 눈을 감고 있으면 이벤트로 카운트

with mp_holistic.Holistic(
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
        height, width, _ = image.shape
        ratio = height / width
        new_height = int(RESIZE_WIDTH * ratio)
        image = cv2.resize(image, (RESIZE_WIDTH, new_height))

        image_rgb = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        results = holistic.process(image_rgb)

        # --- 특징 계산 ---
        if results.face_landmarks:
            face_detected_frames += 1
            face = results.face_landmarks.landmark

            # EAR 계산
            left_eye_top = (face[159].x, face[159].y)
            left_eye_bottom = (face[145].x, face[145].y)
            left_eye_left = (face[33].x, face[33].y)
            left_eye_right = (face[133].x, face[133].y)
            ear = calculate_distance(
                left_eye_top, left_eye_bottom
            ) / calculate_distance(left_eye_left, left_eye_right)

            # 입 너비 계산
            left_mouth_corner = (face[61].x, face[61].y)
            right_mouth_corner = (face[291].x, face[291].y)
            mouth_width = calculate_distance(left_mouth_corner, right_mouth_corner)

            # --- [해결책 2] 캘리브레이션 단계 ---
            if calibration_count < CALIBRATION_FRAMES:
                baseline_mouth_width += mouth_width
                baseline_ear += ear
                calibration_count += 1
                continue  # 캘리브레이션 중에는 다른 분석은 건너뜀
            elif calibration_count == CALIBRATION_FRAMES:
                # 평균을 내어 최종 기준값 설정
                baseline_mouth_width /= CALIBRATION_FRAMES
                baseline_ear /= CALIBRATION_FRAMES
                print(
                    f"\n[캘리브레이션 완료] 기준 입 너비: {baseline_mouth_width:.3f}, 기준 EAR: {baseline_ear:.3f}"
                )
                calibration_count += 1  # 다시 이 블록에 들어오지 않도록

            # --- 분석 데이터 누적 ---
            # 정면 응시
            nose_tip = (face[1].x, face[1].y)
            eye_center = (
                (face[144].x + face[373].x) / 2,
                (face[144].y + face[373].y) / 2,
            )
            if (
                abs(nose_tip[0] - eye_center[0]) < baseline_mouth_width * 0.2
            ):  # 기준값을 동적으로 사용
                gaze_forward_frames += 1

            # 눈 깜빡임 및 긴 눈 감음 동시 분석
            is_eye_closed_now = ear < baseline_ear * 0.8

            if is_eye_closed_now:
                if not is_blinking: # 눈이 막 감기기 시작한 순간
                    is_blinking = True
                    eye_closed_start_time = time.time()
            else: # 눈을 뜬 상태
                if is_blinking: # 눈을 막 뜬 순간
                    closure_duration = time.time() - eye_closed_start_time
                    
                    # 일반적인 깜빡임과 긴 눈 감음을 구분
                    if closure_duration >= LONG_CLOSURE_THRESHOLD_SEC:
                        long_closure_events += 1
                    else:
                        blink_counts += 1 # 짧은 깜빡임만 카운트
                
                is_blinking = False
                eye_closed_start_time = None

            # 미소 (기준값 동적 사용)
            if mouth_width > baseline_mouth_width * 1.2:  # 기준 너비의 120%보다 커지면
                smiling_frames += 1

        if results.pose_landmarks:
            pose_detected_frames += 1
            pose = results.pose_landmarks.landmark
            left_shoulder = (pose[11].x, pose[11].y)
            right_shoulder = (pose[12].x, pose[12].y)
            shoulder_angle = np.degrees(
                np.arctan2(
                    right_shoulder[1] - left_shoulder[1],
                    right_shoulder[0] - left_shoulder[0],
                )
            )
            posture_stability_scores.append(abs(shoulder_angle))

            # --- 손 제스처 분석 ---
            # [개선 1] 부정적인 제스처 감지 (얼굴 만지기)
            if results.face_landmarks and (
                results.left_hand_landmarks or results.right_hand_landmarks
            ):
                nose_tip = np.array(
                    [
                        results.face_landmarks.landmark[1].x,
                        results.face_landmarks.landmark[1].y,
                    ]
                )

                # 왼손이 얼굴 근처에 있는지 확인
                if results.left_hand_landmarks:
                    left_wrist = np.array([pose[15].x, pose[15].y])
                    if (
                        calculate_distance(nose_tip, left_wrist) < 0.2
                    ):  # 코와 손목 거리가 0.2 미만이면
                        face_touching_frames += 1

                # 오른손이 얼굴 근처에 있는지 확인
                if results.right_hand_landmarks:
                    right_wrist = np.array([pose[16].x, pose[16].y])
                    if calculate_distance(nose_tip, right_wrist) < 0.2:
                        face_touching_frames += 1

            # [개선 2] 손 움직임의 총량 계산
            # 왼손
            if results.left_hand_landmarks:
                current_left_hand_pos = np.array([pose[15].x, pose[15].y])
                if prev_left_hand_pos is not None:
                    total_hand_movement += calculate_distance(
                        prev_left_hand_pos, current_left_hand_pos
                    )
                prev_left_hand_pos = current_left_hand_pos
            else:
                prev_left_hand_pos = None

            # 오른손
            if results.right_hand_landmarks:
                current_right_hand_pos = np.array([pose[16].x, pose[16].y])
                if prev_right_hand_pos is not None:
                    total_hand_movement += calculate_distance(
                        prev_right_hand_pos, current_right_hand_pos
                    )
                prev_right_hand_pos = current_right_hand_pos
            else:
                prev_right_hand_pos = None

cap.release()

# --- 3. 최종 통계 분석 및 점수화 ---
effective_frames = max(1, face_detected_frames - CALIBRATION_FRAMES)
video_duration_min = (total_frames / video_fps) / 60

# [해결책 1] 유효 프레임 기준으로 비율 계산
gaze_forward_ratio = (gaze_forward_frames / effective_frames) * 100
blinks_per_minute = (
    (blink_counts / (effective_frames / TARGET_FPS)) * 60 if effective_frames > 0 else 0
)
smiling_ratio = (smiling_frames / effective_frames) * 100
hand_gesture_ratio = (hand_gesture_frames / max(1, pose_detected_frames)) * 100
posture_stability_std = (
    np.std(posture_stability_scores) if posture_stability_scores else 0
)


# (점수화 로직은 이전과 동일)
def to_score(value, ideal_min, ideal_max):
    if value < ideal_min:
        return max(0, 100 * (value / ideal_min))
    elif value > ideal_max:
        return max(0, 100 * (1 - (value - ideal_max) / (value)))
    else:
        return 100


# --- 제스처 통계 및 점수화 (고도화 버전) ---
face_touch_ratio = (face_touching_frames / max(1, pose_detected_frames)) * 100

gaze_score = min(100, (gaze_forward_ratio / 80) * 100)
blink_score = to_score(blinks_per_minute, 10, 30)
eye_habit_penalty = long_closure_events * 10 # 긴 눈 감음 1회당 10점 감점
final_gaze_score = max(0, gaze_score - eye_habit_penalty)

smile_score = min(100, (smiling_ratio / 10) * 100)  # 미소 기준 완화
# 1. 기본 움직임 점수: 총 움직임이 많을수록 긍정적 (최대 100점)
movement_score = min(100, total_hand_movement * 5)  # (가중치 5는 테스트하며 조절)

# 2. 페널티 점수: 얼굴 만지는 비율이 높을수록 큰 감점 (최대 50점 감점)
penalty_score = face_touch_ratio * 2.5  # (가중치 2.5는 테스트하며 조절)

# 3. 최종 점수 = 기본 점수 - 페널티
gesture_score = max(0, movement_score - penalty_score)
posture_score = max(0, 100 - posture_stability_std * 10)

# 최종 결과 출력
print("\n--- AI 면접 분석 결과 (개선 버전) ---")
print(f"정면 응시 비율: {gaze_forward_ratio:.2f}% (점수: {gaze_score:.0f}점)")
print(f"분당 눈 깜빡임: {blinks_per_minute:.2f}회 (점수: {blink_score:.0f}점)")
print(f"긴 눈 감음 횟수: {long_closure_events}회 (습관 페널티: -{eye_habit_penalty:.0f}점)")
print(f"최종 시선 처리 점수: {final_gaze_score:.0f}점")
print(f"미소 시간 비율: {smiling_ratio:.2f}% (점수: {smile_score:.0f}점)")
print(f"손 움직임 총량: {total_hand_movement:.2f} (기본 점수: {movement_score:.0f}점)")
print(
    f"불필요한 얼굴 터치 비율: {face_touch_ratio:.2f}% (페널티: -{penalty_score:.0f}점)"
)
print(f"최종 제스처 점수: {gesture_score:.0f}점")
print(
    f"자세 안정도 (변동성): {posture_stability_std:.2f} (점수: {posture_score:.0f}점)"
)
print("------------------------------------")
