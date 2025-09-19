// components/molecules/SelectionCard.tsx
/**
 * ROLE
 * - 인터뷰 setup단계에서 공용으로 사용되는 카드 컴포넌트
 */

type SelectionCardProps = {
  id: number;
  title: string;
  description?: string;
  icon?: React.ReactNode; // ✅ 문자열이 아닌 ReactNode
  selected: boolean;
  onSelect: (id: number) => void;
};

const SelectionCard = ({
  id,
  title,
  description,
  icon,
  selected,
  onSelect,
}: SelectionCardProps) => {
  return (
    <div
      onClick={() => onSelect(id)}
      className={[
        'cursor-pointer flex gap-6 transition-all duration-200 hover:shadow-lg',
        'bg-neutral-100 border rounded-xl',
        'flex-col items-center text-center justify-center p-8',
        'w-full h-full',
        selected
          ? 'border-brand-primary bg-white shadow-lg'
          : 'border-neutral-500',
      ].join(' ')}
    >
      {/* 아이콘 영역 */}
      <div className="flex justify-center items-center flex-shrink-0">
        <div className="w-20 h-20 bg-white border border-neutral-300 rounded-full flex items-center justify-center">
          <div className="w-12 h-12 flex items-center justify-center">
            {icon}
          </div>
        </div>
      </div>

      {/* 텍스트 영역 */}
      <div className={'flex flex-col gap-3 items-center'}>
        <h3 className="typo-h3 text-neutral-900">{title}</h3>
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
