import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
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
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const initializeSession = async () => {
      const stored = apiClient.getStoredTokens();
      setAccessToken(stored.access);
      setRefreshToken(stored.refresh);

      if (!stored.access && !stored.refresh) {
        setIsLoading(false);
        return;
      }

      try {
        if (!stored.access && stored.refresh) {
          await apiClient.refreshToken(stored.refresh);
        }
        const userData = await apiClient.getCurrentUser();
        const current = apiClient.getStoredTokens();
        if (active) {
          setUser(userData);
          setAccessToken(current.access);
          setRefreshToken(current.refresh);
        }
      } catch (err) {
        const current = apiClient.getStoredTokens();
        if (active) {
          setUser(null);
          setAccessToken(current.access);
          setRefreshToken(current.refresh);
          setError(err instanceof Error ? err.message : 'Session initialization failed');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void initializeSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const tokens = await apiClient.login(username, password);
      apiClient.storeTokens(tokens.access, tokens.refresh);
      setAccessToken(tokens.access);
      setRefreshToken(tokens.refresh);

      const userData = await apiClient.getCurrentUser();
      const current = apiClient.getStoredTokens();
      setUser(userData);
      setAccessToken(current.access);
      setRefreshToken(current.refresh);
    } catch (err) {
      apiClient.clearTokens();
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      setError(err instanceof Error ? err.message : 'Login failed');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const stored = apiClient.getStoredTokens();
      if (stored.refresh) {
        await apiClient.logout(stored.refresh);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Logout failed');
    } finally {
      apiClient.clearTokens();
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      setIsLoading(false);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const stored = apiClient.getStoredTokens();
      if (!stored.refresh) {
        throw new Error('No refresh token is available');
      }
      await apiClient.refreshToken(stored.refresh);
      const userData = await apiClient.getCurrentUser();
      const current = apiClient.getStoredTokens();
      setUser(userData);
      setAccessToken(current.access);
      setRefreshToken(current.refresh);
    } catch (err) {
      const current = apiClient.getStoredTokens();
      if (!current.access || !current.refresh) {
        apiClient.clearTokens();
        setUser(null);
        setAccessToken(null);
        setRefreshToken(null);
      }
      setError(err instanceof Error ? err.message : 'Session refresh failed');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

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
