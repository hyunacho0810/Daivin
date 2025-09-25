// src/components/molecules/Report/ExperienceCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Pill from '@/components/atoms/ui/Pill';

type ExperienceCardProps = {
  /** 카드 제목 (예: "하드 스킬" / "소프트 스킬") */
  title: string;
  /** 상단 오른쪽 파란 배지 텍스트 */
  badgeLabel: string;
  /** 설명 문단 */
  description: string;
  /** 보유 키워드 목록 */
  myKeywords: string[];
  /** 필요 키워드 목록 */
  requiredKeywords: string[];
  /** 클래스 확장 (선택) */
  className?: string;
};

export default function ExperienceCard({
  title,
  badgeLabel,
  description,
  myKeywords,
  requiredKeywords,
  className,
}: ExperienceCardProps) {
  return (
    <Card
      className={`flex flex-col items-center p-[50px] gap-[50px] w-full h-full bg-white shadow-[0_4px_16px_rgba(0,0,0,0.06)] rounded-2xl ${className}`}
    >
      {/* 헤더: 타이틀 + 배지 */}
      <CardHeader className="w-full p-0">
        <div className="w-full flex items-center justify-between gap-[21px]">
          <CardTitle className="text-[20px] leading-[24px] font-bold text-neutral-900">
            {title}
          </CardTitle>

          {/* Figma: 파란 솔리드 pill (63x38, 10px 15px) */}
          <span
            className="inline-flex items-center justify-center px-[15px] py-[10px] min-w-[63px] min-h-[38px] rounded-full bg-brand-primary text-white text-[15px] leading-[18px] font-semibold whitespace-nowrap"
            aria-label={badgeLabel}
            title={badgeLabel}
          >
            {badgeLabel}
          </span>
        </div>
      </CardHeader>

      <CardContent className="w-full p-0 flex flex-col gap-[40px]">
        {/* 설명 */}
        <p className="w-full typo-body-lg leading-5 text-neutral-900">
          {description}
        </p>

        {/* 키워드 섹션들 */}
        <div className="w-full flex flex-col gap-[40px]">
          {/* 보유 키워드 */}
          <section className="w-full flex flex-col gap-[14px]">
            <h3 className="text-[18px] leading-[21px] font-bold text-neutral-900">
              보유 키워드
            </h3>

            <div className="flex flex-wrap items-center gap-[14px]">
              {myKeywords.length > 0 ? (
                myKeywords.map((k) => (
                  <Pill
                    key={`my-${k}`}
                    variant="info"
                    size="sm"
                    className="min-h-[27px] min-w-[58px] text-[14px] leading-[17px]"
                    aria-label={`보유 키워드: ${k}`}
                  >
                    {k}
                  </Pill>
                ))
              ) : (
                <span className="text-neutral-500 text-sm">
                  표시할 키워드가 없어요
                </span>
              )}
            </div>
          </section>

          {/* 필요 키워드 */}
          <section className="w-full flex flex-col gap-[14px]">
            <h3 className="text-[18px] leading-[21px] font-bold text-neutral-900">
              필요 키워드
            </h3>

            <div className="flex flex-wrap items-center gap-[14px]">
              {requiredKeywords.length > 0 ? (
                requiredKeywords.map((k) => (
                  <Pill
                    key={`need-${k}`}
                    variant="warning"
                    size="sm"
                    className="min-h-[27px] min-w-[58px] text-[14px] leading-[17px] text-neutral-700"
                    aria-label={`필요 키워드: ${k}`}
                  >
                    {k}
                  </Pill>
                ))
              ) : (
                <span className="text-neutral-500 text-sm">
                  필요 키워드가 없어요
                </span>
              )}
            </div>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
