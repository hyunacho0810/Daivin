import { Heart, Play } from "lucide-react";

interface MainCardProps {
  id: string;
  title: string;
  date: string;
  duration: number;
  thumbnailUrl?: string;
  isBookmarked?: boolean;
  onBookmarkToggle?: (id: string) => void;
}

export function MainCard({
  id,
  title,
  date,
  duration,
  thumbnailUrl,
  isBookmarked = false,
  onBookmarkToggle,
}: MainCardProps) {
  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).replace(/\./g, '.').replace(/\s/g, '');
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow max-w-sm">
      {/* 썸네일 영역 */}
      <div className="relative aspect-video bg-gray-100">
        {thumbnailUrl ? (
          <img 
            src={thumbnailUrl} 
            alt={title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
          </div>
        )}
        
        {/* 재생 시간 */}
        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
          {formatDuration(duration)}
        </div>
      </div>
      
      {/* 카드 하단 정보 */}
      <div className="p-3">
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-900 truncate mb-1 text-sm">
              {title}
            </h3>
            <p className="text-xs text-gray-500">
              {formatDate(date)}
            </p>
          </div>
          
          {/* 북마크 버튼 */}
          <button
            onClick={() => onBookmarkToggle?.(id)}
            className="flex-shrink-0 p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <Heart 
              className={`w-4 h-4 ${
                isBookmarked 
                  ? 'fill-red-500 text-red-500' 
                  : 'text-gray-400 hover:text-red-400'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}