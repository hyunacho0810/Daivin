import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/ui';
import { useInterviewSetupStore } from '@/stores/interviewSetup.store';
import { useInterviewSessionStore } from '@/stores/interviewSession.store';
import http from '@/api/http';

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
