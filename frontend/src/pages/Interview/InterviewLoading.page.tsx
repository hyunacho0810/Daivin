import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
// import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
import { useInterviewSessionStore } from '@/stores/interviewSession.store';
import http from '@/api/http';

const useInterviewSetupStore = (() => {
  // 스토어의 상태를 저장할 변수 (클로저를 이용해 상태 유지)
  let state = {
    setupData: {
      companyId: 1, // 테스트용 데이터
      interviewType: 0, // 테스트용 데이터
      details: {
        title: '프론트엔드 개발자 면접', // 테스트용 데이터
        jobId: 1, // 테스트용 데이터
        resumeId: 1, // 테스트용 데이터
        showTimer: true,
        showQuestionText: true,
      },
    },
  };

  // 실제 스토어와 동일한 인터페이스를 가진 객체를 반환
  return {
    // Zustand의 getState() 메서드를 모방
    getState: () => ({
      ...state,
      setCompany: (companyId: number) => {
        state.setupData = { ...state.setupData, companyId };
      },
      setInterviewType: (interviewType: number) => {
        state.setupData = { ...state.setupData, interviewType };
      },
      setDetails: (patch: object) => {
        state.setupData = {
          ...state.setupData,
          details: {
            ...state.setupData.details,
            ...patch,
          },
        };
      },
      resetSetup: () => {
        state = {
          setupData: {
            companyId: 0,
            interviewType: 0,
            details: {
              title: "",
              jobId: 0,
              resumeId: 0,
              showTimer: false,
              showQuestionText: false,
            },
          },
        };
      },
      // 개발용 목업이므로, 세부 설정이 완료되었다고 가정하고 항상 true를 반환
      isSetupCompleted: (step: 'company' | 'interviewType' | 'details') => {
        if (step === 'details') {
          const d = state.setupData.details;
          return !!d.title && d.jobId != null && d.resumeId != null;
        }
        return true;
      },
      getPayload: () => {
        const { setupData } = state;
        if (
          !setupData.companyId ||
          !setupData.details.jobId ||
          !setupData.details.resumeId ||
          !setupData.details.title ||
          setupData.interviewType == null
        ) {
          throw new Error('[Mock] Payload creation failed: Incomplete data');
        }
        return {
          companyId: setupData.companyId,
          jobId: setupData.details.jobId,
          formSubmissionId: setupData.details.resumeId,
          title: setupData.details.title,
          interviewType: setupData.interviewType,
        };
      },
    }),
  };
})();

function InterviewLoadingPage() {
  const navigate = useNavigate();
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setInterviewSession = useInterviewSessionStore(
    (state) => state.setInterviewSession,
  );
  const sid = useInterviewSessionStore((state) => state.sid);

  useEffect(() => {
    const createInterviewSession = async () => {
      // 스토어에서 직접 상태 및 함수 가져오기
      const { getPayload, isSetupCompleted } =
        useInterviewSetupStore.getState();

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
          const { sid, session_token, ws_url } = response.data;
          setInterviewSession({
            sid,
            sessionToken: session_token,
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
    <section className="h-full rounded-2xl bg-white shadow-md flex flex-col items-center justify-center">
      <div className="text-center">
        {error ? (
          <>
            <h2 className="typo-h2 text-red-500 mb-4">오류 발생</h2>
            <p className="text-neutral-600">{error}</p>
          </>
        ) : (
          <>
            <h2 className="typo-h2 text-neutral-900 mb-4">
              {isReady ? '면접이 준비되었습니다' : 'AI 면접관을 생성중입니다...'}
            </h2>
            <p className="text-neutral-600">
              {isReady
                ? '아래 버튼을 눌러 면접을 시작하세요.'
                : '잠시만 기다려주세요. 최상의 면접 경험을 위해 준비 중입니다.'}
            </p>
          </>
        )}
      </div>

      {/* 액션 버튼 - 하단 고정 */}
      <div className="absolute bottom-10 right-10">
        <Button
          variant="default"
          onClick={handleStartInterview}
          disabled={!isReady}
          className="px-8 py-6 text-lg"
        >
          면접 시작
        </Button>
      </div>
    </section>
  );
}

export default InterviewLoadingPage;
