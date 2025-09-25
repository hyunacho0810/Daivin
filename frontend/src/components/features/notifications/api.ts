import http from "../../../api/http";

export type NotificationItem = {
  id: string | number;
  title: string;
  body?: string;
  createdAt: string; // ISO
  isRead: boolean;
  link?: string;
};

export async function fetchNotifications(): Promise<NotificationItem[]> {
  const { data } = await http.get("/notifications"); // 서버 응답에 맞게 경로/필드 조정
  // 예시 매핑
  const list = data?.body?.content ?? data?.content ?? [];
  return list.map((it: any) => ({
    id: it.id,
    title: it.title ?? it.interviewTitle ?? "",
    body: it.body ?? "",
    createdAt: it.createdAt ?? it.submittedAt ?? new Date().toISOString(),
    isRead: Boolean(it.isRead ?? false),
    link: it.link ?? `/interviews/${it.interviewId ?? it.id}`,
  }));
}
