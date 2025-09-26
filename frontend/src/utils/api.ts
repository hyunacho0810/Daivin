import http from '../api/http';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export interface NotificationItem {
  id: number;
  eventType: 'INTERVIEW_EVALUATION_COMPLETED';
  interviewId: number;
  interviewTitle: string;
  status: 'COMPLETED';
  notifiedAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  pageInfo: {
    page: number;
    totalPages: number;
    size: number;
    totalElements: number;
  };
}

export const notificationApi = {
  getNotifications: async (): Promise<NotificationsResponse> => {
    const response = await http.get('/v1/notifications');
    return response.data;
  },

  deleteNotification: async (notificationId: number): Promise<void> => {
    await http.delete(`/v1/notifications/${notificationId}`);
  },

  deleteAllNotifications: async (): Promise<void> => {
    await http.delete('/v1/notifications');
  },

  getSSEUrl: (): string => {
    return `${API_BASE_URL}/sse/stream`;
  },
};