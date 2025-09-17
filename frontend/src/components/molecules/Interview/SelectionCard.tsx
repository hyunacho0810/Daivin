// components/molecules/SelectionCard.tsx
type SelectionCardProps = {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  icon?: React.ReactNode;
  logoSrc?: string;
  selected: boolean;
  onSelect: (id: string) => void;
  size?: 'sm' | 'md' | 'lg' | 'auto';
  layout?: 'vertical' | 'horizontal';
};

const SelectionCard = ({
  id,
  title,
  subtitle,
  description,
  icon,
  logoSrc,
  selected,
  onSelect,
  size = 'auto',
  layout = 'vertical',
}: SelectionCardProps) => {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(id);
    }
  };

  return (
    <div
      role="radio"
      aria-checked={selected}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onClick={() => onSelect(id)}
      className={[
        'cursor-pointer flex gap-6 transition-all duration-200 hover:shadow-lg',
        'bg-neutral-100 border rounded-xl',
        layout === 'vertical'
          ? 'flex-col items-center text-center justify-center p-8'
          : 'flex-row items-center text-left p-6',
        size === 'auto' ? 'w-full h-full' : '',
        selected
          ? 'border-brand-primary bg-white shadow-lg'
          : 'border-neutral-500',
      ].join(' ')}
    >
      {/* 아이콘/로고 영역 */}
      {(icon || logoSrc) && (
        <div className="flex justify-center items-center flex-shrink-0">
          {logoSrc ? (
            <div className="w-20 h-20 bg-white border border-neutral-300 rounded-full flex items-center justify-center">
              <img
                src={logoSrc}
                alt={`${title} 로고`}
                className="w-12 h-12 object-contain"
              />
            </div>
          ) : (
            <div className="w-12 h-12 flex items-center justify-center">
              {icon}
            </div>
          )}
        </div>
      )}

      {/* 텍스트 영역 */}
      <div
        className={`flex flex-col gap-3 ${layout === 'vertical' ? 'items-center' : 'items-start'}`}
      >
        <h3 className="typo-h3 text-neutral-900">{title}</h3>
        {subtitle && <p className="typo-body text-neutral-700">{subtitle}</p>}
        {description && (
          <p className="typo-caption text-neutral-500 whitespace-pre-line">
            {description}
          </p>
        )}
      </div>
    </div>
  );
};

export { SelectionCard };
export type { SelectionCardProps };
