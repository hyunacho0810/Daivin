import { Card } from '@/components/ui/card';

type QuestionHeaderProps = {
  videoUrl?: string;
  questionText: string;
  questionIntent: string;
};

function QuestionHeader({
  videoUrl,
  questionText,
  questionIntent,
}: QuestionHeaderProps) {
  console.log(videoUrl);
  return (
    <div className="flex flex-row justify-center items-stretch gap-12 w-full max-w-[1140px] min-h-[300px]">
      {/* 비디오 영역 */}
      <div className="flex flex-col justify-center items-center w-[547.5px] h-[300px] bg-white rounded-2xl overflow-hidden">
        {videoUrl ? (
          <video
            src={`${videoUrl}#t=0.1`}
            muted
            playsInline
            preload="metadata"
            controls
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <span className="text-gray-500">비디오가 없습니다</span>
          </div>
        )}
      </div>

      {/* 질문 정보 영역 */}
      <div className="flex flex-col justify-between items-start w-[542.5px]">
        {/* 질문 섹션 */}
        <div className="flex flex-col items-start gap-2 w-full">
          <h3 className="typo-h2 text-neutral-900 leading-7">질문</h3>
          <Card className="flex flex-col justify-center items-center p-6 w-full">
            <p className="typo-body-lg text-neutral-900 min-h-[3.5rem] leading-relaxed flex items-center">
              {questionText}
            </p>
          </Card>
        </div>

        {/* 질문 의도 섹션 */}
        <div className="flex flex-col items-start gap-2 w-full">
          <h3 className="typo-h2 text-neutral-900 leading-7">질문 의도</h3>
          <Card className="flex flex-col justify-center items-center p-6 w-full">
            <p className="typo-body-lg text-neutral-900 min-h-[3.5rem] leading-relaxed flex items-center">
              {questionIntent}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default QuestionHeader;
