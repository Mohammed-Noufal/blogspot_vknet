export interface AuthResponse {
  accessToken: string;
  tokenType: string;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  authorUsername: string;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
}

export interface Comment {
  id: number;
  content: string;
  authorUsername: string;
  createdAt: string;
  updatedAt: string;
}

export interface Page<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface ApiError {
  message?: string;
  errors?: Record<string, string>;
}
