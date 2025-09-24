import { http } from '@/api/http';

export interface UpdateUserNameRequest {
  name: string;
}

export interface UserResponse {
  authenticated: boolean;
  id: number;
  email: string;
  name: string;
  picture: string;
}

export interface ApiResponse<T> {
  code: number;
  body: T;
}

export async function updateUserName(name: string): Promise<UserResponse> {
  const { data } = await http.patch<UserResponse>('/api/me/name', {
    name
  });
  console.log('Raw API Response:', data);
  return data;
}