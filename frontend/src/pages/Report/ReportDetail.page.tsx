import { useState, useEffect, useMemo } from 'react';
import type { Report } from '@/components/features/report/type';
import { QuestionNavigation } from '@/components/organisms/Report/QuestionNavigation';
import QuestionHeader from '@/components/organisms/Report/QuestionHeader';
import { fetchRecordings } from '@/components/features/report/api';
import type { RecordingList } from '@/components/features/report/type';

type Props = {
  report: Report;
  interviewId: string;
};

function ReportDetailPage({ report, interviewId }: Props) {
  // 활성 질문 번호
  const [activeQuestion, setActiveQuestion] = useState(1);
  // RecordingList 상태
  const [recordingList, setRecordingList] = useState<RecordingList | null>(
    null,
  );

  // onQuestionSelect를 위한 핸들러
  const handleQuestionSelect = (questionNum: number) => {
    setActiveQuestion(questionNum);
  };

  // totalQuestions 계산
  const totalQuestions = report.detailedAnalysis.length;

  // RecordingList 데이터 로드
  useEffect(() => {
    (async () => {
      try {
        const data = await fetchRecordings(Number(interviewId));
        setRecordingList(data);
      } catch (e) {
        setRecordingList(null);
        console.error('[fetchRecordings] 실패', e);
      }
    })();
  }, [interviewId]);

  // 현재 질문과 ID
  const currentQuestion = report.detailedAnalysis[activeQuestion - 1];
  const currentQuestionId = currentQuestion?.questionId;

  // 현재 질문에 해당하는 녹화본만 필터링
  const currentRecording = recordingList?.items.find(
    (r) => r.questionId === currentQuestionId,
  );

  return (
    <div className="flex flex-col bg-report-bg rounded-2xl">
      {/* QuestionNavigation 컴포넌트에 준비된 props를 전달합니다. */}
      <QuestionNavigation
        totalQuestions={totalQuestions}
        activeQuestion={activeQuestion}
        onQuestionSelect={handleQuestionSelect}
      />

      <div className="flex flex-col gap-12 lg:gap-16 p-6 sm:p-8 lg:p-12">
        <QuestionHeader
          videoUrl={currentRecording?.url}
          questionText={currentQuestion.question}
          questionIntent={currentQuestion.intent}
        />
      </div>
    </div>
  );
}

export default ReportDetailPage;
