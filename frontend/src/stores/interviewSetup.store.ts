// src\stores\interviewSetup.store.ts
import { create } from 'zustand'; // store 생성을 위한 함수
import { persist } from 'zustand/middleware'; // 데이터를 브라우저 저장소에 자동으로 저장/불러옴

/**
 * 면접 설정에 필요한 데이터 타입 정의
 */
type InterviewSetupData = {
  // 1. 기업
  companyId?: number;

  // 2. 면접 유형
  interviewType?: number;

  // 3. 세부설정
  details?: {
    title?: string; // 면접 제목
    jobId?: number; // 직무
    formSubmissionId?: number; // 이력서
    showTimer?: boolean; // 타이머 표시여부
    showQuestionText?: boolean; // 질문텍스트 표시여부
  };
};

/**
 * store에서 사용할 모든 기능 타입 정의
 */
type InterviewSetupStore = {
  setupData: InterviewSetupData; // 실제 데이터를 담는 부분

  // 함수 타입 정의 (매개변수타입) => 리턴타입
  // 기업 선택
  setCompany: (companyId: number) => void;

  // 면접유형 선택
  setInterviewType: (interviewType: number) => void;

  // 세부설정 입력
  // patch 형태로 부분 업데이트 (+ undefined 금지)
  setDetails: (
    patch: Partial<NonNullable<InterviewSetupData['details']>>,
  ) => void;

  // 단계 완료 여부
  isSetupCompleted: (step: 'company' | 'interviewType' | 'details') => boolean;

  // 상태 초기화
  resetSetup: () => void;

  // 백으로 보낼 최종 페이로드
  getPayload: () => {
    companyId: number;
    jobId: number;
    formSubmissionId: number;
    title: string;
    interviewType: number;
  };
};

/**
 * 초기값 정의
 */
const initial: InterviewSetupData = {
  companyId: undefined,
  interviewType: undefined,
  details: {
    title: undefined,
    jobId: undefined,
    formSubmissionId: undefined,
    showTimer: true,
    showQuestionText: true,
  },
};

/**
 * store 생성
 */
const useInterviewSetupStore = create<InterviewSetupStore>()(
  // persist로 감싸서 새로고침 시에도 데이터 유지
  persist(
    // zustand가 제공하는 함수들
    (set, get) => ({
      setupData: initial,

      // 기업 선택
      setCompany: (companyId) =>
        set((state) => ({
          // set함수로 상태 업데이트, state는 현재 스토어에 저장된 모든 데이터
          setupData: { ...state.setupData, companyId },
        })),

      // 면접유형 선택
      setInterviewType: (interviewType) =>
        set((state) => ({
          setupData: { ...state.setupData, interviewType },
        })),

      // 세부설정 입력
      setDetails: (patch) =>
        set((state) => ({
          setupData: {
            ...state.setupData,
            details: {
              ...(state.setupData.details ?? {}), // 기존 details복사 (없으면 빈 객체)
              ...patch, // patch로 받은 새로운 데이터들로 덮어쓰기
            },
          },
        })),

      // 단계 완료 여부 확인
      isSetupCompleted: (step) => {
        const { setupData } = get(); // get()으로 현재 상태 가져오기
        // 단계별 완료 조건 확인
        switch (step) {
          case 'company':
            return setupData.companyId != null;
          case 'interviewType':
            return setupData.interviewType != null;
          case 'details': {
            const d = setupData.details ?? {}; // details가 null/undefined라면 빈 객체 사용(런타임 에러 방지)
            return (
              !!d.title && // 문자열 존재여부 체크
              d.jobId != null && // 0도 유효한 설계 (!!라면 0도 false)
              d.formSubmissionId != null &&
              typeof d.showTimer === 'boolean' &&
              typeof d.showQuestionText === 'boolean'
            );
          }
          default:
            return false;
        }
      },

      // 상태 초기화
      // 현재 상태와 상관 없이 새 값으로 교체할 때는 객체형태 가능
      resetSetup: () => set({ setupData: initial }),

      // 백으로 보낼 페이로드 리턴
      getPayload: () => {
        const { setupData } = get();

        if (
          setupData?.companyId == null ||
          setupData?.interviewType == null ||
          !setupData?.details ||
          !setupData.details.title ||
          setupData.details.jobId == null ||
          setupData.details.formSubmissionId == null ||
          typeof setupData.details.showTimer !== 'boolean' ||
          typeof setupData.details.showQuestionText !== 'boolean'
        ) {
          throw new Error('Setup incomplete');
        }

        return {
          companyId: setupData.companyId,
          jobId: setupData.details.jobId,
          formSubmissionId: setupData.details.formSubmissionId,
          title: setupData.details.title,
          interviewType: setupData.interviewType,
        };
      },
    }),
    {
      name: 'interview-setup', // LocalStorage 키
      version: 1,
    },
  ),
);

export { useInterviewSetupStore };
export type { InterviewSetupData, InterviewSetupStore };
