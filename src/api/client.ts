// Environment variable fallback
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/';

const API_PATH = 'api';

const apiClient = {
  // Login and get tokens
  async login(username: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/${API_PATH}/token/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, password }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Login failed');
    }

    const data = await response.json();
    return data; // { access, refresh }
  },

  // Refresh token
  async refreshToken(refresh: string) {
    const response = await fetch(`${API_BASE_URL}/${API_PATH}/token/refresh/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Token refresh failed');
    }

    const data = await response.json();
    return data; // { access, refresh }
  },

  // Get current user
  async getCurrentUser(accessToken: string) {
    const response = await fetch(`${API_BASE_URL}${API_PATH}/accounts/user/`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch user');
    }

    return await response.json(); // user info
  },

  // Logout
  async logout(refreshToken: string) {
    const response = await fetch(`${API_BASE_URL}${API_PATH}/accounts/user/logout/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refresh: refreshToken }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Logout failed');
    }
  },

  // Get robots
  async getRobots() {
    const response = await fetch(`${API_BASE_URL}${API_PATH}/robots/manage/`, {
      method: 'GET',
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || 'Failed to fetch robots');
    }

    return await response.json(); // robot list
  },

  // Simple token storage helpers (to be used by auth context)
  storeTokens(access: string, refresh: string) {
    localStorage.setItem('auth_access', access);
    localStorage.setItem('auth_refresh', refresh);
  },

  getStoredTokens() {
    return {
      access: localStorage.getItem('auth_access') || null,
      refresh: localStorage.getItem('auth_refresh') || null,
    };
  },

  clearTokens() {
    localStorage.removeItem('auth_access');
    localStorage.removeItem('auth_refresh');
  },
};

export default apiClient;