import React, {createContext, useCallback, useContext, useEffect, useState} from 'react';
import apiClient from '../api/client';

type AuthContextType = {
  user: Record<string, unknown> | null;
  accessToken: string | null;
  refreshToken: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  isLoading: boolean;
  error: string | null;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<Record<string, unknown> | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false); // Changed from true to false
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false); // Add this to prevent multiple refreshes

  // Load tokens from localStorage on mount
  useEffect(() => {
    const stored = apiClient.getStoredTokens();
    setAccessToken(stored.access || null);
    setRefreshToken(stored.refresh || null);

    if (stored.access) {
      // Attempt to get user info to verify token validity
      apiClient.getCurrentUser(stored.access).then(userData => {
        setUser(userData);
        setIsLoading(false); // Set to false after initial check
      }).catch(() => {
        // Token may be expired or invalid; clear and try refresh
        apiClient.refreshToken(stored.refresh || '').then(() => {
          setIsLoading(false);
        }).catch(() => {
          apiClient.clearTokens();
          setUser(null);
          setAccessToken(null);
          setRefreshToken(null);
          setIsLoading(false);
        });
      });
    } else {
      setIsLoading(false); // Ensure isLoading is false when no tokens exist
    }
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await apiClient.login(username, password);
      setAccessToken(data.access);
      setRefreshToken(data.refresh);
      apiClient.storeTokens(data.access, data.refresh);
      setUser(null); // will be refreshed below
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      if (refreshToken) {
        await apiClient.logout(refreshToken);
      }
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      apiClient.clearTokens();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logout failed');
    } finally {
      setIsLoading(false);
    }
  }, [refreshToken]);

  const refreshSession = useCallback(async () => {
    if (isRefreshing) return; // Prevent multiple concurrent refreshes
    setIsRefreshing(true);
    setError(null);
    try {
      if (refreshToken) {
        const data = await apiClient.refreshToken(refreshToken);
        setAccessToken(data.access);
        setRefreshToken(data.refresh);
        apiClient.storeTokens(data.access, data.refresh);
        setUser(null); // will refetch
        const userData = await apiClient.getCurrentUser(data.access);
        setUser(userData);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Session refresh failed');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [refreshToken, isRefreshing]);

  // Effect to keep user in sync when access token changes
  useEffect(() => {
    if (accessToken) {
      apiClient.getCurrentUser(accessToken).then(userData => {
        setUser(userData);
      }).catch(() => {
        // token invalid, try refresh
        if (refreshToken) {
          refreshSession();
        } else {
          logout();
        }
      });
    } else {
      setUser(null);
    }
  }, [accessToken, logout, refreshSession, refreshToken]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        refreshToken,
        login,
        logout,
        refreshSession,
        isLoading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

export default AuthContext;