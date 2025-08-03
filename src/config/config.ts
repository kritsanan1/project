/**
 * Main application configuration
 * This file contains the primary configuration settings for the application
 */

export interface AppConfig {
  appName: string;
  version: string;
  environment: 'development' | 'staging' | 'production';
  debug: boolean;
}

export const config: AppConfig = {
  appName: 'Project Task List',
  version: '1.0.0',
  environment:
    process.env.NODE_ENV === 'production' ? 'production' : 'development',
  debug: process.env.NODE_ENV !== 'production',
};

export default config;
