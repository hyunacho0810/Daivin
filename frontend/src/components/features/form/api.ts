import { http } from '@/api/http';
import type {
  SubmissionsResponse,
  FetchSubmissionsParams,
  SubmissionListResult,
  FormDataAPI,
  SubmissionRequest
} from './type';

/**
 * Fetch submissions list API function
 */
export async function fetchSubmissions(
  params: FetchSubmissionsParams = {}
): Promise<SubmissionListResult> {
  const { size = 2, after } = params;

  // Build query parameters object
  const queryParams: Record<string, string> = {
    size: size.toString(),
  };

  // Add conditional parameters
  if (after) {
    queryParams.after = after;
  }

  // HTTP request
  const { data } = await http.get<SubmissionsResponse>('/v1/submissions', {
    params: queryParams
  });

  // Type guard
  if (!data || !Array.isArray(data.items)) {
    return {
      items: [],
      pageInfo: { size: 0, hasNext: false }
    };
  }

  // DTO -> ViewModel mapping
  return {
    items: data.items.map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      updatedAt: item.updatedAt,
      companyId: item.companyId,
    })),
    pageInfo: data.pageInfo,
  };
}

/**
 * Delete submission API function
 */
export async function deleteSubmission(submissionId: number): Promise<void> {
  await http.delete(`/v1/submissions/${submissionId}`);
}

/**
 * Create new form API function
 */
export async function createForm(companySlug: string): Promise<FormDataAPI> {
  const { data } = await http.post<FormDataAPI>(`/v1/forms/${companySlug}`);
  return data;
}

/**
 * Fetch existing submission API function
 */
export async function fetchSubmission(submissionId: string): Promise<FormDataAPI> {
  const { data } = await http.get<FormDataAPI>(`/v1/submissions/${submissionId}`);
  return data;
}

/**
 * Save draft API function
 */
export async function saveDraft(
  submissionId: number,
  submissionData: SubmissionRequest
): Promise<void> {
  await http.put(`/v1/submissions/${submissionId}/draft`, submissionData);
}

/**
 * Submit final form API function
 */
export async function submitForm(
  submissionId: number,
  submissionData: SubmissionRequest
): Promise<void> {
  await http.put(`/v1/submissions/${submissionId}/submit`, submissionData);
}