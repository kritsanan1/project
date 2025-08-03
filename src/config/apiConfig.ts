/**
 * API configuration settings
 * Contains base URLs, endpoints, and API-related configurations
 */

export interface ApiConfig {
  baseUrl: string;
  timeout: number;
  retryAttempts: number;
  endpoints: {
    auth: string;
    users: string;
    tasks: string;
  };
}

export const apiConfig: ApiConfig = {
  baseUrl: process.env.VITE_API_BASE_URL || 'http://localhost:3000/api',
  timeout: 10000, // 10 seconds
  retryAttempts: 3,
  endpoints: {
    auth: '/auth',
    users: '/users',
    tasks: '/tasks',
  },
};

export default apiConfig;
