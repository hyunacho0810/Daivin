import defaultInterviewerImage from "@/assets/interviewer-default.png";
import backgroundImage from "@/assets/background_img.jpg";
import fallbackIdleImage from "@/assets/image.png";     // 기본 정지 이미지
import fallbackSpeakingVideo from "@/assets/video.mp4"; // 기본 말하기 영상

type InterviewerVideoProps = {
  // 재생 상태: true면 video loop, false면 image
  isSpeaking: boolean;
  // 커스텀 자원 주입 가능 (옵션)
  speakingVideo?: string; // 말하기 상태에서 재생할 비디오
  idleImage?: string;     // 대기 상태에서 보여줄 이미지
  interviewerName?: string; // 면접관 이름 라벨
  className?: string;
};

const InterviewerVideo = ({
  isSpeaking,
  speakingVideo = fallbackSpeakingVideo,
  idleImage = fallbackIdleImage,
  interviewerName = "면접관",
  className = "",
}: InterviewerVideoProps) => {
  return (
    <div
      className={`relative w-full h-full rounded-xl overflow-hidden ${className}`}
      style={{
        backgroundImage: `url(${backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      {/* 말하기 상태: 비디오 루프 (WebAudio로 이미 소리 재생되므로 비디오는 muted) */}
      {isSpeaking ? (
        <video
          src={speakingVideo}
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-contain select-none pointer-events-none"
        />
      ) : (
        // 대기 상태: 이미지
        <img
          src={idleImage}
          alt={`${interviewerName} 면접관`}
          className="w-full h-full object-contain select-none pointer-events-none"
          onError={(e) => {
            const target = e.currentTarget as HTMLImageElement;
            target.src = defaultInterviewerImage;
          }}
        />
      )}

      {/* 면접관 이름 라벨 */}
      <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-lg">
        <span className="typo-caption">{interviewerName}</span>
      </div>
    </div>
  );
};

export { InterviewerVideo };
export type { InterviewerVideoProps };
