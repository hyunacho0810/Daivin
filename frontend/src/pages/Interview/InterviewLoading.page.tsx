import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
import { useInterviewSessionStore } from '@/stores/interviewSession.store';
import { Spinner } from '@/components/ui/shadcn-io/spinner';
import http from '@/api/http';

const interviewTips = [
  {
    "id": 1,
    "title": "첫인상은 5초 안에 결정됩니다",
    "tip": "카메라 앞에 앉을 때는 밝은 미소와 자신감 있는 자세로 시작하세요. 첫 5초가 전체 인상을 좌우합니다."
  },
  {
    "id": 2,
    "title": "AI 면접도 시선처리가 중요합니다",
    "tip": "화면이 아닌 카메라 렌즈를 바라보며 답변하세요. 그래야 면접관에게 눈을 마주치는 효과를 줍니다."
  },
  {
    "id": 3,
    "title": "목소리 톤은 밝고 또렷하게 해주세요",
    "tip": "AI는 발화의 톤과 속도도 분석합니다. 너무 빠르지 않고 명확한 발음으로 이야기하세요."
  },
  {
    "id": 4,
    "title": "STAR 기법을 활용해보세요",
    "tip": "상황(S), 과제(T), 행동(A), 결과(R) 순서로 답변을 구성하면 논리적인 답변 구조를 만들 수 있습니다."
  },
  {
    "id": 5,
    "title": "제스처는 적당히해주세요",
    "tip": "손을 너무 과하게 움직이면 산만해 보일 수 있습니다. 가볍게 강조할 때만 사용하세요."
  },
  {
    "id": 6,
    "title": "배경과 조명 체크해주세요",
    "tip": "조명이 어두우면 표정 인식이 어려울 수 있습니다. 얼굴이 잘 보이도록 밝고 깔끔한 배경을 준비하세요."
  },
  {
    "id": 7,
    "title": "연습은 실전처럼!",
    "tip": "실제 AI 면접 환경과 유사하게 카메라를 켜고 연습하세요. 답변 습관이 몸에 배면 실제 상황에서도 긴장 완화에 도움이 됩니다."
  }
];

function InterviewLoadingPage() {
  const navigate = useNavigate();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [autoPlayPaused, setAutoPlayPaused] = useState(false);

  const setInterviewSession = useInterviewSessionStore(
    (state) => state.setInterviewSession,
  );
  const sid = useInterviewSessionStore((state) => state.sid);

  useEffect(() => {
    if (!isReady && !autoPlayPaused) {
      const interval = setInterval(() => {
        setCurrentTipIndex((prev) => (prev + 1) % interviewTips.length);
      }, 10000);

      return () => clearInterval(interval);
    }
  }, [isReady, autoPlayPaused]);

  const handleNextTip = () => {
    setAutoPlayPaused(true);
    setCurrentTipIndex((prev) => (prev + 1) % interviewTips.length);
    // 5초 후 자동 재생 재개
    setTimeout(() => setAutoPlayPaused(false), 5000);
  };

  const handlePrevTip = () => {
    setAutoPlayPaused(true);
    setCurrentTipIndex((prev) => (prev - 1 + interviewTips.length) % interviewTips.length);
    // 5초 후 자동 재생 재개
    setTimeout(() => setAutoPlayPaused(false), 5000);
  };

  useEffect(() => {
    const createInterviewSession = async () => {
      // 스토어에서 직접 상태 및 함수 가져오기
      const { getPayload, isSetupCompleted, setupData } =
        useInterviewSetupStore.getState();

      // 디버깅을 위해 현재 스토어 상태를 콘솔에 출력합니다.
      console.log('현재 interviewSetup.store 상태:', setupData);

      // 방어 로직: 설정이 완료되지 않았다면 API 호출 중단
      if (!isSetupCompleted('details')) {
        setError(
          '면접 설정이 완료되지 않았습니다. 설정 페이지로 돌아가 완료해주세요.',
        );
        // 3초 후 이전 페이지로 리디렉션
        setTimeout(() => navigate(-1), 3000);
        return;
      }

      try {
        const payload = getPayload();

        const response = await http.post('/v1/interviews', payload);

        if (response.status === 200 || response.status === 201) {
          const { sid, session_id, ws_url } = response.data;
          setInterviewSession({
            sid,
            sessionID: session_id,
            wsUrl: ws_url,
          });
          setIsReady(true);
        } else {
          throw new Error(`Server responded with status: ${response.status}`);
        }
      } catch (err) {
        console.error('Failed to create interview session:', err);
        setError(
          '면접 세션을 생성하는 데 실패했습니다. 잠시 후 다시 시도해주세요.',
        );
      }
    };

    createInterviewSession();
    // navigate와 setInterviewSession은 React state나 prop이 아니므로 일반적으로 안정적입니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate, setInterviewSession]);

  const handleStartInterview = () => {
    if (sid) {
      navigate(`/interview/${sid}`);
    } else {
      // 이 경우는 거의 발생하지 않지만, 안전장치로 추가
      setError('면접 세션 ID가 없습니다. 다시 시도해주세요.');
    }
  }; 

  return (
    <div className="min-h-[calc(100svh-56px)] bg-gray-50 flex items-center justify-center p-6 overflow-hidden">
      <div className="w-full max-w-4xl">
        {error ? (
          <div className="text-center bg-white rounded-2xl shadow-lg p-16 min-h-96">
            <h2 className="text-2xl font-bold text-red-500 mb-4">오류 발생</h2>
            <p className="text-neutral-600 text-lg">{error}</p>
          </div>
        ) : isReady ? (
          <div className="text-center bg-white rounded-2xl shadow-lg p-16 min-h-96 flex flex-col justify-center items-center">
            <h2 className="text-3xl font-bold text-neutral-900 mb-6">
              면접이 준비되었습니다
            </h2>
            <p className="text-neutral-600 text-lg mb-8">
              아래 버튼을 눌러 면접을 시작하세요.
            </p>
            <Button
              variant="default"
              onClick={handleStartInterview}
              className="px-10 py-4 text-lg font-medium"
            >
              면접 시작
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-lg p-16 h-96">
            <div className="flex flex-col lg:flex-row items-stretch gap-16 h-full">
              {/* 왼쪽: 로딩 스피너 영역 */}
              <div className="flex-1 flex flex-col justify-center items-center lg:items-start text-center lg:text-left">
                <div className="flex justify-center lg:justify-start mb-8">
                  <Spinner variant="circle" className="w-20 h-20 text-blue-500" />
                </div>
                <h2 className="text-3xl font-bold text-neutral-900 mb-4">
                  AI 면접관 생성중입니다
                </h2>
                <p className="text-neutral-600 text-lg leading-relaxed">
                  잠시만 기다려주세요.<br />
                  최상의 면접 경험을 위해 준비 중입니다.
                </p>
              </div>

              {/* 오른쪽: 꿀팁 박스 */}
              <div className="flex-1 flex flex-col justify-center items-center">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm w-full h-full flex flex-col justify-center relative">
                  {/* 왼쪽 화살표 */}
                  <button
                    onClick={handlePrevTip}
                    className="absolute left-2 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-blue-600 hover:text-blue-800 transition-all duration-200 cursor-pointer"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>

                  {/* 오른쪽 화살표 */}
                  <button
                    onClick={handleNextTip}
                    className="absolute right-2 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-blue-600 hover:text-blue-800 transition-all duration-200 cursor-pointer"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>

                  {/* 꿀팁 제목 */}
                  <div className="flex justify-center items-center mb-1">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center">
                      <span className="text-white text-base">💡</span>
                    </div>
                    <h3 className="text-lg font-semibold text-blue-700">면접 Tip</h3>
                  </div>

                  {/* 꿀팁 내용 - 고정 높이 */}
                  <div className="flex-1 flex flex-col justify-center min-h-[120px] px-8">
                    <h4 className="font-bold text-gray-900 mb-4 text-lg leading-snug text-center">
                      {interviewTips[currentTipIndex].title}
                    </h4>
                    <p className="text-gray-600 text-sm leading-relaxed text-center">
                      {interviewTips[currentTipIndex].tip}
                    </p>
                  </div>

                  {/* 진행 표시 */}
                  <div className="flex justify-center gap-1 mt-4">
                    {interviewTips.map((_, index) => (
                      <div
                        key={index}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                          index === currentTipIndex ? 'bg-blue-500' : 'bg-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default InterviewLoadingPage;