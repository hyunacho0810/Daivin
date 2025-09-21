/**
 * 직무 관련
 */
// 서버 응답 형태
export type JobAPI = {
  id: number;
  name: string;
};

// 화면에서 쓸 뷰 모델
export type Job = {
  jobId: number;
  name: string;
};

/**
 * 이력서 관련
 */
export type ResumeAPI = {
  id: number;
  title: string;
  status: 'SUBMITTED' | 'DRAFT';
  updatedAt: string; 
  companyId: number;
};

// 화면에서 쓰는 타입
export type Resume = {
  resumeId: number;
  title: string;
  companyId: number;
};

// 서버 응답 (목록 + 페이지정보)
export type ResumeListResponse = {
  items: ResumeAPI[];
    pageInfo: {
    size: number;
    hasNext: boolean;
    nextCursor?: string;
  };
};

// 클라이언트 요청 파라미터 타입
export type FetchResumesParams = {
  size?: number;
  after?: string;
};

// 페이지네이션 정보와 함께 리턴하는 타입
export type ResumeListResult = {
  resumes: Resume[];
  hasNext: boolean;
  nextCursor?: string;
};
