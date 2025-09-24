import { useParams } from 'react-router-dom';
import type {
  Report,
  ScaleLabel,
  HumanLabel,
} from '@/components/features/report/type';
import ScoreChart from '@/components/molecules/Report/ScoreChart';

type Props = {
  report: Report;
  toHumanLabel: (s: ScaleLabel) => HumanLabel;
};

function OverallReportPage({ report, toHumanLabel }: Props) {
  const { interviewId } = useParams<{ interviewId: string }>();

  function ScoreHeader() {
    return (
      <section className="bg-blue-800 rounded-t-2xl p-6 text-white flex items-center gap-12 px-20 py-12">
        {/* 왼쪽에 원형 차트 */}
        <ScoreChart score={80} />
        {/* 오른쪽에 텍스트 */}
        <h2 className="text-3xl font-bold flex-1">
          " 직무와 인재상에 대한 깊은 이해와 열정을 갖춘 지원자 "
        </h2>
      </section>
    );
  }

  return (
    <div className="flex flex-col">
      <ScoreHeader />
      <div className="flex flex-col gap-16 p-12">
        {/* 좋았어요/아쉬워요 섹션 */}
        <div className="flex gap-11">
          <div className="flex-1">
            <div className="flex items-center gap-4 mb-4">
              {/* <CheckCircle className="text-green-500" /> */}
              <h3 className="text-2xl font-bold text-green-500">좋았어요</h3>
            </div>
            {/* 피드백 카드들 */}
          </div>

          <div className="flex-1">
            <div className="flex items-center gap-4 mb-4">
              {/* <AlertTriangle className="text-red-500" /> */}
              <h3 className="text-2xl font-bold text-red-500">아쉬워요</h3>
            </div>
            {/* 피드백 카드들 */}
          </div>
        </div>

        {/* 나머지 섹션들도 유사하게... */}
      </div>
    </div>
  );
}

export default OverallReportPage;
