import http from '@/api/http';
import type { Report } from './type';
import type { RecordingList } from './type';

/**
 * 면접 평가 결과 조회 API 함수
 * /v1/interviews/{id}/analysis
 */
export async function fetchReport(interviewId: number): Promise<Report> {
  // 1. 요청 보내기
  const res = await http.get<Report>(`/v1/interviews/${interviewId}/analysis`);

  // 2. 그대로 사용
  return res.data;
}

/**
 * 면접 동영상 list 조회 API 함수
 * /v1/interviews/{interviewId}/recordings
 */
export async function fetchRecordings(
  interviewId: number,
): Promise<RecordingList> {
  // 1. 요청 보내기
  const res = await http.get<RecordingList>(
    `/v1/interviews/${interviewId}/recordings`,
  );

  return res.data;
}
