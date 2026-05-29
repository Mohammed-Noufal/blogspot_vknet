import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api, clearToken, getToken, getUsernameFromToken, setToken } from './api';

interface AuthContextValue {
  username: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function resolveUsername(): string | null {
  const token = getToken();
  return token ? getUsernameFromToken(token) : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [username, setUsername] = useState<string | null>(resolveUsername);

  const login = useCallback(async (user: string, password: string) => {
    const response = await api.login(user, password);
    setToken(response.accessToken);
    setUsername(getUsernameFromToken(response.accessToken));
  }, []);

  const register = useCallback(async (user: string, email: string, password: string) => {
    const response = await api.register(user, email, password);
    setToken(response.accessToken);
    setUsername(getUsernameFromToken(response.accessToken));
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUsername(null);
  }, []);

  const value = useMemo(
    () => ({
      username,
      isAuthenticated: Boolean(username),
      login,
      register,
      logout,
    }),
    [username, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
