import http from '../../../api/http';

// API 응답 타입 정의
export interface InterviewResponse {
  id: number;
  companyName: string;
  jobName: string;
  formSubmissionId: number;
  interviewType: number;
  status: 'UPLOADED' | 'COMPLETED';
  title: string;
  createdAt: string;
  firstThumbnailUrl: string | null;
  overallScore: number | null;
}

// 프론트엔드에서 사용할 타입 (기존 InterviewRecord와 호환)
export interface InterviewRecord {
  id: string;
  title: string;
  date: string;
  duration?: number; // API에서 제공되지 않으므로 optional로 변경
  thumbnailUrl?: string;
  companyName: string;
  jobName: string;
  interviewType: number;
  formSubmissionId: number;
  status: 'UPLOADED' | 'COMPLETED';
  overallScore: number | null;
}

// API 응답을 프론트엔드 타입으로 변환하는 함수
export const transformInterviewResponse = (apiData: InterviewResponse): InterviewRecord => {
  // createdAt을 "YYYY.MM.DD" 형식으로 변환
  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}.${month}.${day}`;
  };

  return {
    id: apiData.id.toString(),
    title: apiData.title,
    date: formatDate(apiData.createdAt),
    thumbnailUrl: apiData.firstThumbnailUrl || undefined,
    companyName: apiData.companyName,
    jobName: apiData.jobName,
    interviewType: apiData.interviewType,
    formSubmissionId: apiData.formSubmissionId,
    status: apiData.status,
    overallScore: apiData.overallScore,
  };
};

// 면접 목록 조회 API
export const getInterviews = async (): Promise<InterviewRecord[]> => {
  try {
    const response = await http.get<InterviewResponse[]>('/v1/interviews');
    console.log('원본 API 응답:', response);
    console.log('응답 데이터:', response.data);
    const transformedData = response.data.map(transformInterviewResponse);
    console.log('변환된 데이터:', transformedData);
    return transformedData;
  } catch (error) {
    console.error('Failed to fetch interviews:', error);
    throw error;
  }
};

// 면접 삭제 API
export const deleteInterview = async (id: string): Promise<void> => {
  try {
    console.log(`삭제 API 호출 시작 - ID: ${id}`);
    const numericId = parseInt(id, 10);
    console.log(`변환된 숫자 ID: ${numericId}`);
    const response = await http.delete(`/v1/interviews/${numericId}`);
    console.log('삭제 API 응답:', response);
    console.log('삭제 성공 - 상태 코드:', response.status);
  } catch (error: any) {
    console.error('면접 삭제 실패:', error);
    console.error('에러 상세:', error.response?.data);
    throw error;
  }
};

// 회사명에 따른 태그 정보
export const getInterviewTypeInfo = (companyName: string) => {
  if (companyName.includes('삼성') || companyName.toLowerCase().includes('samsung')) {
    return { label: '삼성 전자', variant: 'samsung' as const };
  } else {
    return { label: 'LG CNS', variant: 'lgcns' as const };
  }
};