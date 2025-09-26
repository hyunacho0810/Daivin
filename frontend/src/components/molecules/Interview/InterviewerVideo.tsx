import defaultInterviewerImage from "@/assets/interviewer-default.png";
import backgroundImage from "@/assets/background_img.jpg";

type InterviewerVideoProps = {
  interviewerImage?: string; // 면접관 이미지 경로
  interviewerName?: string; // 면접관 이름
  className?: string;
};

const InterviewerVideo = ({ 
  interviewerImage = defaultInterviewerImage, // 기본 면접관 이미지
  interviewerName = "면접관",
  className = "" 
}: InterviewerVideoProps) => {
  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden ${className}`}
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* 면접관 이미지 */}
      <img
        src={interviewerImage}
        alt={`${interviewerName} 면접관`}
        className="w-full h-full object-contain"
        onError={(e) => {
          // 이미지 로드 실패 시 기본 이미지
          const target = e.target as HTMLImageElement;
          target.src = defaultInterviewerImage;
        }}
      />

      {/* 면접관 이름 */}
      <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-lg">
        <span className="typo-caption">{interviewerName}</span>
      </div>
    </div>
  );
};

export { InterviewerVideo };
export type { InterviewerVideoProps };