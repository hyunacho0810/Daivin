import http from "../../../api/http";

export type NotificationItem = {
  id: number;
  eventType: 'INTERVIEW_EVALUATION_COMPLETED';
  interviewId: number;
  interviewTitle: string;
  status: 'COMPLETED';
  notifiedAt: string;
};

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const { data } = await http.get("/v1/notifications");
  return data.body?.items ?? [];
}
