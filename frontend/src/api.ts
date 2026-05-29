import type { ApiError, AuthResponse, Comment, Page, Post } from './types';

const TOKEN_KEY = 'blog_access_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

export function getUsernameFromToken(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return typeof decoded.sub === 'string' ? decoded.sub : null;
  } catch {
    return null;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(path, { ...options, headers });

  if (!response.ok) {
    let error: ApiError = { message: 'Something went wrong.' };
    try {
      error = (await response.json()) as ApiError;
    } catch {
      // ignore parse errors
    }
    const message =
      error.message ??
      (error.errors ? Object.values(error.errors).join(', ') : `Request failed (${response.status})`);
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  login(username: string, password: string) {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  register(username: string, email: string, password: string) {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password }),
    });
  },

  getPosts(page = 0, size = 10) {
    return request<Page<Post>>(`/api/posts?page=${page}&size=${size}`);
  },

  getPost(id: number) {
    return request<Post>(`/api/posts/${id}`);
  },

  createPost(title: string, content: string) {
    return request<Post>('/api/posts', {
      method: 'POST',
      body: JSON.stringify({ title, content }),
    });
  },

  updatePost(id: number, title: string, content: string) {
    return request<Post>(`/api/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ title, content }),
    });
  },

  deletePost(id: number) {
    return request<{ message: string }>(`/api/posts/${id}`, { method: 'DELETE' });
  },

  getComments(postId: number, page = 0, size = 20) {
    return request<Page<Comment>>(`/api/posts/${postId}/comments?page=${page}&size=${size}`);
  },

  addComment(postId: number, content: string) {
    return request<Comment>(`/api/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },

  updateComment(postId: number, commentId: number, content: string) {
    return request<Comment>(`/api/posts/${postId}/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ content }),
    });
  },

  deleteComment(postId: number, commentId: number) {
    return request<{ message: string }>(`/api/posts/${postId}/comments/${commentId}`, {
      method: 'DELETE',
    });
  },
};
