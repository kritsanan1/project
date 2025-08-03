import { supabase } from '@/config/supabase';

export interface APIKey {
  id: string;
  user_id: string;
  team_id?: string;
  name: string;
  description?: string;
  key_hash: string;
  permissions: string[];
  rate_limit: {
    requests_per_minute: number;
    requests_per_hour: number;
    requests_per_day: number;
  };
  usage_stats: {
    total_requests: number;
    requests_today: number;
    last_used: string;
  };
  is_active: boolean;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface APIEndpoint {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  parameters: Array<{
    name: string;
    type: string;
    required: boolean;
    description: string;
  }>;
  response_schema: Record<string, any>;
  rate_limit: number;
  permissions_required: string[];
}

export interface WebhookConfig {
  id: string;
  user_id: string;
  team_id?: string;
  name: string;
  url: string;
  events: string[];
  secret: string;
  is_active: boolean;
  retry_config: {
    max_retries: number;
    retry_delay: number;
    backoff_multiplier: number;
  };
  headers: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface APIUsageLog {
  id: string;
  api_key_id: string;
  endpoint: string;
  method: string;
  status_code: number;
  response_time: number;
  request_size: number;
  response_size: number;
  ip_address: string;
  user_agent: string;
  timestamp: string;
}

export class ThirdPartyAPIService {
  private baseUrl = '/api/v1';

  // API Key Management
  async createAPIKey(keyData: {
    name: string;
    description?: string;
    permissions: string[];
    rate_limit?: Partial<APIKey['rate_limit']>;
    expires_at?: string;
  }): Promise<{ apiKey: APIKey; key: string }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Generate API key
      const key = this.generateAPIKey();
      const keyHash = await this.hashAPIKey(key);

      const { data, error } = await supabase
        .from('api_keys')
        .insert({
          user_id: user.id,
          name: keyData.name,
          description: keyData.description,
          key_hash: keyHash,
          permissions: keyData.permissions,
          rate_limit: {
            requests_per_minute: 60,
            requests_per_hour: 1000,
            requests_per_day: 10000,
            ...keyData.rate_limit,
          },
          usage_stats: {
            total_requests: 0,
            requests_today: 0,
            last_used: new Date().toISOString(),
          },
          expires_at: keyData.expires_at,
          is_active: true,
        })
        .select()
        .single();

      if (error) throw error;

      return { apiKey: data, key };
    } catch (error) {
      console.error('Error creating API key:', error);
      throw error;
    }
  }

  async getUserAPIKeys(): Promise<APIKey[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('api_keys')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching API keys:', error);
      return [];
    }
  }

  async revokeAPIKey(keyId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('api_keys')
        .update({ is_active: false })
        .eq('id', keyId);

      if (error) throw error;
    } catch (error) {
      console.error('Error revoking API key:', error);
      throw error;
    }
  }

  // API Endpoints Documentation
  getAPIEndpoints(): APIEndpoint[] {
    return [
      {
        path: '/posts',
        method: 'GET',
        description: 'Retrieve user posts with optional filtering',
        parameters: [
          { name: 'limit', type: 'integer', required: false, description: 'Number of posts to return (max 100)' },
          { name: 'offset', type: 'integer', required: false, description: 'Number of posts to skip' },
          { name: 'platform', type: 'string', required: false, description: 'Filter by platform' },
          { name: 'status', type: 'string', required: false, description: 'Filter by post status' },
          { name: 'start_date', type: 'string', required: false, description: 'Filter posts after this date (ISO 8601)' },
          { name: 'end_date', type: 'string', required: false, description: 'Filter posts before this date (ISO 8601)' },
        ],
        response_schema: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                content: { type: 'string' },
                platforms: { type: 'array', items: { type: 'string' } },
                status: { type: 'string' },
                created_at: { type: 'string' },
                analytics: { type: 'object' },
              },
            },
          },
          pagination: {
            type: 'object',
            properties: {
              total: { type: 'integer' },
              limit: { type: 'integer' },
              offset: { type: 'integer' },
            },
          },
        },
        rate_limit: 100,
        permissions_required: ['posts:read'],
      },
      {
        path: '/posts',
        method: 'POST',
        description: 'Create a new post',
        parameters: [
          { name: 'content', type: 'string', required: true, description: 'Post content' },
          { name: 'platforms', type: 'array', required: true, description: 'Target platforms' },
          { name: 'media_urls', type: 'array', required: false, description: 'Media URLs to include' },
          { name: 'scheduled_for', type: 'string', required: false, description: 'Schedule date (ISO 8601)' },
          { name: 'profile_key', type: 'string', required: false, description: 'Ayrshare profile key' },
        ],
        response_schema: {
          data: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              content: { type: 'string' },
              platforms: { type: 'array', items: { type: 'string' } },
              status: { type: 'string' },
              created_at: { type: 'string' },
            },
          },
        },
        rate_limit: 50,
        permissions_required: ['posts:write'],
      },
      {
        path: '/analytics',
        method: 'GET',
        description: 'Get analytics data',
        parameters: [
          { name: 'start_date', type: 'string', required: true, description: 'Start date for analytics (ISO 8601)' },
          { name: 'end_date', type: 'string', required: true, description: 'End date for analytics (ISO 8601)' },
          { name: 'platforms', type: 'array', required: false, description: 'Filter by platforms' },
          { name: 'metrics', type: 'array', required: false, description: 'Specific metrics to include' },
        ],
        response_schema: {
          data: {
            type: 'object',
            properties: {
              summary: { type: 'object' },
              platform_breakdown: { type: 'object' },
              time_series: { type: 'array' },
              top_posts: { type: 'array' },
            },
          },
        },
        rate_limit: 200,
        permissions_required: ['analytics:read'],
      },
      {
        path: '/ai/suggestions',
        method: 'POST',
        description: 'Generate AI content suggestions',
        parameters: [
          { name: 'content', type: 'string', required: true, description: 'Original content to analyze' },
          { name: 'platforms', type: 'array', required: true, description: 'Target platforms' },
          { name: 'suggestion_types', type: 'array', required: false, description: 'Types of suggestions to generate' },
        ],
        response_schema: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                suggestion_type: { type: 'string' },
                suggested_content: { type: 'string' },
                confidence_score: { type: 'number' },
              },
            },
          },
        },
        rate_limit: 20,
        permissions_required: ['ai:read'],
      },
      {
        path: '/teams',
        method: 'GET',
        description: 'Get user teams',
        parameters: [],
        response_schema: {
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                role: { type: 'string' },
                members_count: { type: 'integer' },
              },
            },
          },
        },
        rate_limit: 100,
        permissions_required: ['teams:read'],
      },
    ];
  }

  // Webhook Management
  async createWebhook(webhookData: {
    name: string;
    url: string;
    events: string[];
    headers?: Record<string, string>;
  }): Promise<WebhookConfig> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const secret = this.generateWebhookSecret();

      const { data, error } = await supabase
        .from('webhooks')
        .insert({
          user_id: user.id,
          name: webhookData.name,
          url: webhookData.url,
          events: webhookData.events,
          secret,
          is_active: true,
          retry_config: {
            max_retries: 3,
            retry_delay: 1000,
            backoff_multiplier: 2,
          },
          headers: webhookData.headers || {},
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating webhook:', error);
      throw error;
    }
  }

  async getUserWebhooks(): Promise<WebhookConfig[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('webhooks')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching webhooks:', error);
      return [];
    }
  }

  async updateWebhook(webhookId: string, updates: Partial<WebhookConfig>): Promise<WebhookConfig> {
    try {
      const { data, error } = await supabase
        .from('webhooks')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', webhookId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating webhook:', error);
      throw error;
    }
  }

  async deleteWebhook(webhookId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('webhooks')
        .delete()
        .eq('id', webhookId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting webhook:', error);
      throw error;
    }
  }

  // Webhook Event Delivery
  async deliverWebhookEvent(event: {
    type: string;
    data: any;
    user_id: string;
    team_id?: string;
  }): Promise<void> {
    try {
      // Get active webhooks for this user that listen to this event type
      const { data: webhooks } = await supabase
        .from('webhooks')
        .select('*')
        .eq('user_id', event.user_id)
        .eq('is_active', true)
        .contains('events', [event.type]);

      if (!webhooks || webhooks.length === 0) return;

      // Deliver to each webhook
      for (const webhook of webhooks) {
        await this.deliverToWebhook(webhook, event);
      }
    } catch (error) {
      console.error('Error delivering webhook event:', error);
    }
  }

  private async deliverToWebhook(webhook: WebhookConfig, event: any): Promise<void> {
    const payload = {
      id: this.generateEventId(),
      type: event.type,
      data: event.data,
      timestamp: new Date().toISOString(),
    };

    const signature = this.generateWebhookSignature(payload, webhook.secret);

    const headers = {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Event': event.type,
      'User-Agent': 'AI-Social-Media-Manager/1.0',
      ...webhook.headers,
    };

    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      // Log delivery attempt
      await this.logWebhookDelivery(webhook.id, {
        status_code: response.status,
        success: response.ok,
        response_time: 0, // Would measure actual response time
        payload_size: JSON.stringify(payload).length,
      });

      if (!response.ok) {
        throw new Error(`Webhook delivery failed: ${response.status}`);
      }
    } catch (error) {
      console.error('Webhook delivery error:', error);
      
      // Log failed delivery
      await this.logWebhookDelivery(webhook.id, {
        status_code: 0,
        success: false,
        error: error.message,
        response_time: 0,
        payload_size: JSON.stringify(payload).length,
      });

      // Implement retry logic here
      await this.scheduleWebhookRetry(webhook, payload, 1);
    }
  }

  // API Usage Analytics
  async getAPIUsageStats(keyId?: string, dateRange?: { start: string; end: string }): Promise<{
    total_requests: number;
    requests_by_endpoint: Record<string, number>;
    requests_by_status: Record<string, number>;
    avg_response_time: number;
    rate_limit_hits: number;
    usage_over_time: Array<{ date: string; requests: number }>;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('api_usage_logs')
        .select(`
          *,
          api_keys!inner(user_id)
        `)
        .eq('api_keys.user_id', user.id);

      if (keyId) {
        query = query.eq('api_key_id', keyId);
      }

      if (dateRange) {
        query = query
          .gte('timestamp', dateRange.start)
          .lte('timestamp', dateRange.end);
      }

      const { data: logs, error } = await query;
      if (error) throw error;

      if (!logs || logs.length === 0) {
        return {
          total_requests: 0,
          requests_by_endpoint: {},
          requests_by_status: {},
          avg_response_time: 0,
          rate_limit_hits: 0,
          usage_over_time: [],
        };
      }

      // Calculate statistics
      const totalRequests = logs.length;
      const requestsByEndpoint = logs.reduce((acc, log) => {
        acc[log.endpoint] = (acc[log.endpoint] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const requestsByStatus = logs.reduce((acc, log) => {
        const statusGroup = Math.floor(log.status_code / 100) * 100;
        acc[`${statusGroup}xx`] = (acc[`${statusGroup}xx`] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const avgResponseTime = logs.reduce((sum, log) => sum + log.response_time, 0) / logs.length;
      const rateLimitHits = logs.filter(log => log.status_code === 429).length;

      // Usage over time (daily aggregation)
      const usageOverTime = this.aggregateUsageByDay(logs);

      return {
        total_requests: totalRequests,
        requests_by_endpoint: requestsByEndpoint,
        requests_by_status: requestsByStatus,
        avg_response_time: avgResponseTime,
        rate_limit_hits: rateLimitHits,
        usage_over_time: usageOverTime,
      };
    } catch (error) {
      console.error('Error getting API usage stats:', error);
      return {
        total_requests: 0,
        requests_by_endpoint: {},
        requests_by_status: {},
        avg_response_time: 0,
        rate_limit_hits: 0,
        usage_over_time: [],
      };
    }
  }

  // Rate Limiting
  async checkRateLimit(apiKeyId: string, endpoint: string): Promise<{
    allowed: boolean;
    remaining: number;
    reset_time: string;
  }> {
    try {
      // Get API key rate limits
      const { data: apiKey } = await supabase
        .from('api_keys')
        .select('rate_limit, usage_stats')
        .eq('id', apiKeyId)
        .single();

      if (!apiKey) {
        return { allowed: false, remaining: 0, reset_time: new Date().toISOString() };
      }

      // Check current usage (simplified - in production, use Redis or similar)
      const now = new Date();
      const minuteAgo = new Date(now.getTime() - 60 * 1000);

      const { data: recentRequests } = await supabase
        .from('api_usage_logs')
        .select('id')
        .eq('api_key_id', apiKeyId)
        .gte('timestamp', minuteAgo.toISOString());

      const currentMinuteRequests = recentRequests?.length || 0;
      const remaining = Math.max(0, apiKey.rate_limit.requests_per_minute - currentMinuteRequests);
      const allowed = remaining > 0;

      return {
        allowed,
        remaining,
        reset_time: new Date(now.getTime() + (60 - now.getSeconds()) * 1000).toISOString(),
      };
    } catch (error) {
      console.error('Error checking rate limit:', error);
      return { allowed: false, remaining: 0, reset_time: new Date().toISOString() };
    }
  }

  // Private helper methods
  private generateAPIKey(): string {
    const prefix = 'asm_'; // AI Social Media Manager
    const randomPart = Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    return prefix + randomPart;
  }

  private async hashAPIKey(key: string): Promise<string> {
    const encoder = new TextEncoder();
    const data = encoder.encode(key);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private generateWebhookSecret(): string {
    return Array.from(crypto.getRandomValues(new Uint8Array(32)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  private generateWebhookSignature(payload: any, secret: string): string {
    // In production, use HMAC-SHA256
    return 'sha256=' + btoa(JSON.stringify(payload) + secret);
  }

  private generateEventId(): string {
    return 'evt_' + Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private async logWebhookDelivery(webhookId: string, delivery: any): Promise<void> {
    try {
      await supabase
        .from('webhook_deliveries')
        .insert({
          webhook_id: webhookId,
          ...delivery,
          timestamp: new Date().toISOString(),
        });
    } catch (error) {
      console.error('Error logging webhook delivery:', error);
    }
  }

  private async scheduleWebhookRetry(webhook: WebhookConfig, payload: any, attempt: number): Promise<void> {
    if (attempt > webhook.retry_config.max_retries) return;

    const delay = webhook.retry_config.retry_delay * Math.pow(webhook.retry_config.backoff_multiplier, attempt - 1);

    // In production, use a job queue like Bull or AWS SQS
    setTimeout(async () => {
      await this.deliverToWebhook(webhook, { type: 'retry', data: payload });
    }, delay);
  }

  private aggregateUsageByDay(logs: APIUsageLog[]): Array<{ date: string; requests: number }> {
    const dailyUsage: Record<string, number> = {};

    logs.forEach(log => {
      const date = log.timestamp.split('T')[0];
      dailyUsage[date] = (dailyUsage[date] || 0) + 1;
    });

    return Object.entries(dailyUsage)
      .map(([date, requests]) => ({ date, requests }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}