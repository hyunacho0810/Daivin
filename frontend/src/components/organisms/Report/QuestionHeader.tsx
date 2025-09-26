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
  return (
    <div className="flex flex-row justify-center items-start gap-12 w-full max-w-[1140px] h-[300px]">
      {/* 비디오 영역 */}
      <div className="flex flex-col justify-center items-center w-[547.5px] h-[300px] bg-white rounded-2xl overflow-hidden">
        {videoUrl ? (
          <video
            src={videoUrl}
            controls
            className="w-full h-full object-cover"
            poster="/placeholder-video.png"
          />
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center">
            <span className="text-gray-500">비디오가 없습니다</span>
          </div>
        )}
      </div>

      {/* 질문 정보 영역 */}
      <div className="flex flex-col justify-center items-start gap-8 w-[542.5px] h-[300px]">
        {/* 질문 섹션 */}
        <div className="flex flex-col items-start gap-5 w-full">
          <h3 className="text-2xl font-bold text-neutral-900 leading-7">
            질문
          </h3>
          <div className="flex flex-col justify-center items-start py-5 px-10 w-full bg-white shadow-sm rounded-2xl">
            <p className="text-sm leading-5 text-neutral-900">{questionText}</p>
          </div>
        </div>

        {/* 질문 의도 섹션 */}
        <div className="flex flex-col items-start gap-5 w-full">
          <h3 className="text-2xl font-bold text-neutral-900 leading-7">
            질문 의도
          </h3>
          <div className="flex flex-col justify-center items-start py-5 px-10 w-full bg-white shadow-sm rounded-2xl">
            <p className="text-sm leading-5 text-neutral-900">
              {questionIntent}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QuestionHeader;
