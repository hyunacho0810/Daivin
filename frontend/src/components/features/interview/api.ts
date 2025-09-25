import http from '@/api/http';
import type {
  JobAPI,
  Job,
  FetchResumesParams,
  ResumeListResult,
  ResumeListResponse,
} from './type';

/**
 * 직무 목록을 가져오는 API 함수
 * v1/jobs?companyId={companyId}
 */
export async function fetchJobOptions(companyId: number): Promise<Job[]> {
  // 1. 요청 보내기
  const { data } = await http.get<JobAPI[]>('/v1/jobs', {
    params: { companyId },
  });

  // 2. 타입 가드
  const list = Array.isArray(data) ? data : [];

  // 3. DTO -> ViewModel 매핑
  return list.map((item) => ({
    jobId: item.id,
    name: item.name,
  }));
}

/**
 * 이력서 목록을 가져오는 API 함수 (페이지네이션 지원)
 */
export async function fetchResumes(
  params: FetchResumesParams = {},
): Promise<ResumeListResult> {
  const { size = 10, after } = params; // params 객체에서 구조분해할당(size 기본값 10)

  // 쿼리파라미터 객체 생성
  const queryParams: Record<string, string> = {
    // key string, value string인 객체 타입
    size: size.toString(), // URL 파라미터는 문자열이므로 변환
  };

  // 조건부 파라미터 추가 (after가 존재할때만)
  if (after) {
    queryParams.after = after;
  }

  // http 요청
  const { data } = await http.get<ResumeListResponse>('/v1/submissions', {
    params: queryParams,
  });

  // 가드
  if (!data || !Array.isArray(data.items)) {
    // 응답이 null/undefined일 경우 || items가 배열이 아닐 경우
    return { resumes: [], hasNext: false }; // 빈 결과 리턴
  }

  const resumes = data.items
    .filter((item) => item.status === 'SUBMITTED') // 필터링
    .map((item) => ({
      resumeId: item.id,
      title: item.title,
      status: item.status,
      updatedAt: item.updatedAt,
      companyId: item.companyId,
    }));

  // DTO -> ViewModel 매핑
  return {
    resumes,
    hasNext: data.pageInfo.hasNext,
    nextCursor: data.pageInfo.nextCursor,
  };
}
