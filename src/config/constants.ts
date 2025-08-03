/**
 * Application-wide constants
 * Contains static values used throughout the application
 */

export const APP_CONSTANTS = {
  // UI Constants
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ITEMS_PER_PAGE: 20,
  DEBOUNCE_DELAY: 300, // milliseconds

  // Storage Keys
  STORAGE_KEYS: {
    USER_PREFERENCES: 'user_preferences',
    AUTH_TOKEN: 'auth_token',
    THEME: 'app_theme',
  },

  // Routes
  ROUTES: {
    HOME: '/',
    PROFILE: '/profile',
    SETTINGS: '/settings',
    LOGIN: '/login',
  },

  // Theme
  THEMES: {
    LIGHT: 'light',
    DARK: 'dark',
    SYSTEM: 'system',
  },
} as const;

export default APP_CONSTANTS;
