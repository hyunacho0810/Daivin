import Pill from '@/components/atoms/ui/Pill';
import { Card } from '@/components/ui/card';
import type { QuestionAnalysis } from '@/components/features/report/type';

type Props = {
  currentQuestion: QuestionAnalysis;
};

// 상태에 따른 한글 라벨
const STATUS_TO_LABEL: Record<'positive' | 'negative', string> = {
  positive: '강점',
  negative: '약점',
};

export default function AnswerEvaluation({ currentQuestion }: Props) {
  const { answerEvaluation } = currentQuestion;
  const score = answerEvaluation.score;
  const strengths = answerEvaluation.strengths || [];
  const weaknesses = answerEvaluation.weaknesses || [];

  return (
    <section
      className="flex flex-col gap-8 w-full max-w-[1140px] mx-auto"
      aria-label="답변 평가"
    >
      <h2 className="typo-h2 text-neutral-900 w-full">답변 평가</h2>

      <Card className="w-full p-10 md:p-12 lg:p-16">
        <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-12 lg:gap-24 w-full">
          {/* 왼쪽: 점수 영역 */}
          <div
            className="flex flex-col justify-center items-center gap-4 flex-shrink-0"
            aria-label={`답변 점수: ${score}점`}
          >
            <div className="w-32 h-32 rounded-full bg-info-light flex items-center justify-center">
              <span className="text-3xl font-semibold text-info">{score}</span>
            </div>
            <div className="text-center">
              <span className="text-base font-semibold text-neutral-700">
                답변 점수
              </span>
            </div>
          </div>

          {/* 오른쪽: 평가 내용 */}
          <div className="flex flex-col items-start gap-8 w-full">
            {/* 긍정적 피드백 (강점) */}
            {strengths.length > 0 && (
              <div className="flex flex-col items-start gap-4 w-full">
                <Pill variant="success" size="lg">
                  {STATUS_TO_LABEL.positive}
                </Pill>
                <div className="flex flex-col items-start gap-2.5 w-full">
                  {strengths.map((strength, index) => (
                    <p key={index} className="w-full typo-body-lg text-neutral-900">
                      • {strength}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* 부정적 피드백 (약점) */}
            {weaknesses.length > 0 && (
              <div className="flex flex-col items-start gap-4 w-full">
                <Pill variant="warning" size="lg">
                  {STATUS_TO_LABEL.negative}
                </Pill>
                <div className="flex flex-col items-start gap-2.5 w-full">
                  {weaknesses.map((weakness, index) => (
                    <p key={index} className="w-full typo-body-lg text-neutral-900">
                      • {weakness}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </Card>
    </section>
  );
}