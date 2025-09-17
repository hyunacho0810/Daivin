// components/molecules/Interview/IntervieweeVideo.tsx

import { useRef, useEffect } from "react";

type IntervieweeVideoProps = {
  mediaStream?: MediaStream | null; // 사용자 카메라 스트림
  isRecording?: boolean;
  isMuted?: boolean;
  className?: string;
};

const IntervieweeVideo = ({ 
  mediaStream = null, 
  isRecording = false,
  isMuted = true, // 본인 목소리는 기본적으로 음소거
  className = "" 
}: IntervieweeVideoProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && mediaStream) {
      videoRef.current.srcObject = mediaStream;
    }
  }, [mediaStream]);

  return (
    <div className={`relative w-full h-full bg-neutral-200 rounded-xl overflow-hidden ${className}`}>
      {/* 사용자 카메라 피드 */}
      {mediaStream ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isMuted}
          playsInline // 모바일에서 인라인 재생
          className="w-full h-full object-cover transform scale-x-[-1]" // 거울 효과
        />
      ) : (
        // 카메라 없을 때 플레이스홀더
        <div className="w-full h-full flex items-center justify-center bg-neutral-100">
          <div className="text-center">
            <div className="w-16 h-16 bg-neutral-300 rounded-full mx-auto mb-2"></div>
            <span className="typo-caption text-neutral-600">카메라를 활성화해주세요</span>
          </div>
        </div>
      )}

      {/* 녹화 상태 표시 */}
      {isRecording && (
        <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-500 text-white px-3 py-1 rounded-full">
          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
          <span className="typo-caption">녹화 중</span>
        </div>
      )}

      {/* 하단 상태 표시 */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2">
        {/* 마이크 상태 */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
          isMuted ? 'bg-red-500/80' : 'bg-green-500/80'
        }`}>
          <div className="w-4 h-4 bg-white rounded-full"></div>
        </div>
        
        {/* 카메라 상태 */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
          mediaStream ? 'bg-green-500/80' : 'bg-red-500/80'
        }`}>
          <div className="w-4 h-4 bg-white rounded-full"></div>
        </div>
      </div>

      {/* 사용자 라벨 */}
      <div className="absolute bottom-4 right-4 bg-black/50 text-white px-3 py-1 rounded-lg">
        <span className="typo-caption">나</span>
      </div>
    </div>
  );
};

export { IntervieweeVideo };
export type { IntervieweeVideoProps };