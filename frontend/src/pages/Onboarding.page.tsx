import { Button } from '@/components/atoms/ui/Button';
import googleLogo from '../assets/OnBoarding/google_logo.png';
import backgroundImg from '../assets/OnBoarding/background_img.jpg';
import human1 from '../assets/OnBoarding/human1.png';
import human2 from '../assets/OnBoarding/human2.png';
import human3 from '../assets/OnBoarding/human3.png';
import pic1 from '../assets/OnBoarding/pic1.png';
import pic2 from '../assets/OnBoarding/pic2.png';
import pic3 from '../assets/OnBoarding/pic3.png';
import pic4 from '../assets/OnBoarding/pic4.png';
import pic5 from '../assets/OnBoarding/pic5.png';
import pic6 from '../assets/OnBoarding/pic6.png';
import pic7 from '../assets/OnBoarding/pic7.png';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

type MainSectionProps = {
  onLogin: () => void;
};

type FeatureSectionProps = {
  blueText: string;
  mainTitle: string;
  subTitle: string;
  images: string[];
  backgroundColor?: 'white' | 'neutral-100';
};

const MainSection = ({ onLogin }: MainSectionProps) => {
  return (
    <section
      className="relative min-h-screen flex flex-col items-center justify-center gap-6 py-10 px-5 overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(238,245,255,0.92) 100%)',
      }}
    >
      {/* 배경 버블 레이어 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">

        {/* 1. 대형(좌상단 시작) — 느리게 큰 궤도 */}
        <span
          className="bubble motion-safe:animate-orbit motion-safe:animate-breathe absolute -top-40 -left-28 rounded-full"
          style={{
            width: 520, height: 520,
            // 극단적 템포: 아주 길게
            ['--dur' as any]: '64s',
            ['--breathe' as any]: '11s',
            background:
              'radial-gradient(circle at 35% 35%, rgba(0,76,255,0.55), rgba(0,158,255,0.25) 58%, rgba(0,158,255,0.08) 100%)',
          }}
        />

        {/* 2. 중형(우하단) — 교차 드리프트, 대비 강함 */}
        <span
          className="bubble motion-safe:animate-cross absolute -bottom-40 -right-24 rounded-full"
          style={{
            width: 400, height: 400,
            ['--dur' as any]: '31s',
            animationDelay: '-9s',
            background:
              'radial-gradient(circle at 40% 40%, rgba(0,158,255,0.65), rgba(0,76,255,0.22) 60%, rgba(0,76,255,0.06) 100%)',
          }}
        />

        {/* 3. 소형 포인트(우상단) — 스프린트(빠르고 자주) */}
        <span
          className="bubble motion-safe:animate-sprint motion-safe:animate-breathe absolute top-6 right-28 rounded-full"
          style={{
            width: 160, height: 160,
            ['--dur' as any]: '10s',
            ['--breathe' as any]: '7s',
            animationDelay: '-2.5s',
            background:
              'radial-gradient(circle at 50% 50%, rgba(0,76,255,0.85), rgba(0,158,255,0.30) 55%, rgba(0,158,255,0.10) 100%)',
          }}
        />

        {/* 4. 대형(좌하단) — 교차 드리프트, 아주 느리게 */}
        <span
          className="bubble motion-safe:animate-cross absolute -bottom-56 -left-44 rounded-full"
          style={{
            width: 600, height: 600,
            ['--dur' as any]: '72s',
            animationDelay: '-18s',
            background:
              'radial-gradient(circle at 30% 30%, rgba(0,158,255,0.40), rgba(0,76,255,0.18) 60%, rgba(0,76,255,0.05) 100%)',
          }}
        />

        {/* 5. 중소형(중앙 근처) — 궤도 + 스프린트 동시(아주 역동적) */}
        <span
          className="bubble absolute top-1/3 left-1/4 rounded-full"
          style={{
            width: 220, height: 220,
            animation: `
              bubble-orbit 26s linear -7s infinite,
              bubble-sprint 13s cubic-bezier(.36,.01,.5,1) -3s infinite,
              bubble-breathe 8s ease-in-out 0s infinite
            `,
            background:
              'radial-gradient(circle at 45% 45%, rgba(0,76,255,0.75), rgba(0,158,255,0.28) 58%, rgba(255,255,255,0.10) 100%)',
          }}
        />
      </div>

      {/* 콘텐츠 */}
      <h1 className="typo-display text-neutral-900 text-center mb-4 relative z-10">
        AI와 함께하는 완벽한 면접 준비 <br /> DAIVIN과 함께하세요
      </h1>
      <h2 className="typo-h2 text-neutral-700 text-center mb-8 relative z-10">
        지금 바로 회원가입하여 자소서 기반의 질문을 받아 연습해보세요
      </h2>
      <Button
        variant="outline"
        size="lg"
        typography="large"
        onClick={onLogin}
        className="relative z-10 flex items-center gap-2"
      >
        <img src={googleLogo} alt="Google" className="w-5 h-5" />
        구글 로그인
      </Button>
    </section>
  );
};


const ProblemSection = () => {
  return (
    <section className="bg-white py-20 px-5 text-center">
      <h3 className="typo-display text-neutral-900 mb-15">
        면접을 준비하면서 이런 생각 해보신적 있지 않으신가요?
      </h3>

      <div className="max-w-4xl mx-auto flex flex-col gap-10">
        {/* 첫 번째 말풍선 */}
        <div className="flex items-center gap-5">
          <img src={human1} alt="사람1" className="w-20 h-20" />
          <div className="bg-neutral-300 text-neutral-900 px-6 py-4 rounded-[20px] typo-h4 flex-1">
            내가 준비하는 기업에 <strong>딱 맞는</strong> 면접을 연습하고 싶어!
          </div>
        </div>

        {/* 두 번째 말풍선 (오른쪽 정렬) */}
        <div className="flex items-center gap-5 flex-row-reverse">
          <img src={human2} alt="사람2" className="w-20 h-20" />
          <div className="bg-info-light text-neutral-900 px-6 py-4 rounded-[20px] typo-h4 flex-1">
            내 자소서 기반으로 한 <strong>나만의</strong> 면접 질문을 받아보고 싶어
          </div>
        </div>

        {/* 세 번째 말풍선 */}
        <div className="flex items-center gap-5">
          <img src={human3} alt="사람3" className="w-20 h-20" />
          <div className="bg-neutral-300 text-neutral-900 px-6 py-4 rounded-[20px] typo-h4 flex-1">
            실제 기업의 <strong>기출문제</strong> 기반으로 연습하고 싶어
          </div>
        </div>
      </div>
    </section>
  );
};

const SolutionSection = () => {
  return (
    <section className="bg-neutral-100 flex items-center justify-center min-h-[50vh] px-5">
      <div className="max-w-5xl mx-auto text-center">
        <h3 className="typo-h1 text-neutral-900 mb-15 !leading-[1.7] translate-y-4">
          삼성 전자, LG CNS 면접 완벽 대비!
          <br />
          실제 면접 기출문제와 내 자소서 기반으로 질문을 받아보세요
          <br />
          AI 면접관과 함께 연습하면 면접에 합격할 수 있을거에요.
        </h3>
      </div>
    </section>


  );
};

// 재사용 가능한 기능 섹션 템플릿 컴포넌트
const FeatureSection = ({
  blueText,
  mainTitle,
  subTitle,
  images,
  backgroundColor = 'neutral-100',
}: FeatureSectionProps) => {
  const bgClass = backgroundColor === 'white' ? 'bg-white' : 'bg-neutral-100';

  const renderImages = () => {
    if (images.length === 1) {
      return (
        <div className="flex justify-center mt-10">
          <img
            src={images[0]}
            alt="기능 이미지"
            className="max-w-4xl w-full h-auto rounded-xl shadow-md"
          />
        </div>
      );
    } else if (images.length === 2) {
      return (
        <div className="flex justify-center gap-5 mt-10 flex-wrap">
          {images.map((image, index) => (
            <img
              key={index}
              src={image}
              alt={`기능 이미지 ${index + 1}`}
              className={`${index === 0 ? 'max-w-lg' : 'max-w-md'} w-full h-auto rounded-xl`}
            />
          ))}
        </div>
      );
    }
  };

  return (
    <section className={`${bgClass} py-20 px-5`}>
      <div className="max-w-5xl mx-auto">
        <div className="text-brand-primary typo-body-lg font-semibold mb-4 text-left">
          {blueText}
        </div>
        <h3 className="typo-h1 text-neutral-900 mb-4 text-left">{mainTitle}</h3>
        <p className="typo-body-lg text-neutral-500 leading-relaxed mb-5 text-left">
          {subTitle}
        </p>
        {renderImages()}
      </div>
    </section>
  );
};

const FinishSection = () => {
  return (
    <section
      className="min-h-screen flex flex-col items-center justify-center gap-6 py-10 px-5"
      style={{
        backgroundImage: `url(${backgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <h1 className="typo-display text-neutral-900 text-center !leading-[1.5] mb-4">
        DAIVIN과 함께 <br />
        합격할 때까지 연습볼까요?
      </h1>
    </section>
  );
};

const OnBoarding = () => {
  const onLogin = () => {
    window.location.href = `${API_BASE}/oauth2/authorization/google`;
  };

  return (
    <div>
      <MainSection onLogin={onLogin} />
      <ProblemSection />
      <SolutionSection />

      {/* 첫 번째 기능: 면접 유형 */}
      <FeatureSection
        blueText="면접 유형"
        mainTitle="삼성전자, LG CNS만의 면접 유형 반영"
        subTitle="삼성전자의 직무면접, 창의면접, 임원 면접 LG CNS의 직무면접, 임원 면접을 더욱 확실하게!"
        images={[pic1, pic2]}
        backgroundColor="white"
      />

      {/* 두 번째 기능: 자기소개서 & 이력서 */}
      <FeatureSection
        blueText="자기소개서 & 이력서"
        mainTitle="내 이력서와 자기소개서 기반으로 한 맞춤 질문"
        subTitle="기업 별로 차별화된 이력서, 자소서 항목을 입력 방법! 기업, 직무 별 자소서를 미리 등록할 수 있어요"
        images={[pic3, pic4]}
        backgroundColor="neutral-100"
      />

      {/* 세 번째 기능: 면접 */}
      <FeatureSection
        blueText="면접"
        mainTitle="AI 면접관과 함께 실감나는 면접 연습"
        subTitle="선택한 면접 유형과 이력서를 기반으로 면접관이 문제를 물어봐요!"
        images={[pic5]}
        backgroundColor="white"
      />

      {/* 네 번째 기능: 레포트 */}
      <FeatureSection
        blueText="레포트"
        mainTitle="AI가 내 면접을 분석하여 레포트 제공!"
        subTitle="내 태도와 답변을 종합하여 종합평가와 문항 별 평가를 제공주어요. 레포트를 통해 면접 실력을 높여보아요!"
        images={[pic6, pic7]}
        backgroundColor="neutral-100"
      />
      <FinishSection />
    </div>
  );
};

export {
  MainSection,
  ProblemSection,
  SolutionSection,
  FeatureSection,
  FinishSection,
};
export default OnBoarding;