import { supabase } from '@/config/supabase';

export interface SocialMention {
  id: string;
  user_id: string;
  team_id?: string;
  platform: string;
  mention_type: 'brand' | 'keyword' | 'hashtag' | 'competitor';
  content: string;
  author: string;
  author_followers: number;
  engagement_metrics: {
    likes: number;
    shares: number;
    comments: number;
    reach?: number;
  };
  sentiment: 'positive' | 'negative' | 'neutral';
  sentiment_score: number;
  keywords: string[];
  url: string;
  published_at: string;
  created_at: string;
  processed: boolean;
}

export interface ListeningKeyword {
  id: string;
  user_id: string;
  team_id?: string;
  keyword: string;
  keyword_type: 'brand' | 'product' | 'competitor' | 'industry';
  platforms: string[];
  is_active: boolean;
  created_at: string;
}

export interface SocialListeningAlert {
  id: string;
  user_id: string;
  team_id?: string;
  alert_type: 'mention_spike' | 'negative_sentiment' | 'competitor_activity' | 'trending_topic';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  data: Record<string, any>;
  is_read: boolean;
  created_at: string;
}

export interface ListeningInsights {
  total_mentions: number;
  sentiment_breakdown: {
    positive: number;
    negative: number;
    neutral: number;
  };
  top_platforms: Array<{
    platform: string;
    mentions: number;
    sentiment_score: number;
  }>;
  trending_topics: Array<{
    topic: string;
    mentions: number;
    growth_rate: number;
  }>;
  influencer_mentions: Array<{
    author: string;
    followers: number;
    mentions: number;
    avg_engagement: number;
  }>;
  time_analysis: Array<{
    date: string;
    mentions: number;
    sentiment_score: number;
  }>;
}

export class SocialListeningService {
  // Add listening keyword
  async addListeningKeyword(keywordData: Omit<ListeningKeyword, 'id' | 'created_at' | 'user_id'>): Promise<ListeningKeyword> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('listening_keywords')
        .insert({
          ...keywordData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding listening keyword:', error);
      throw error;
    }
  }

  // Get user's listening keywords
  async getListeningKeywords(): Promise<ListeningKeyword[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('listening_keywords')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching listening keywords:', error);
      return [];
    }
  }

  // Simulate social media monitoring (in production, integrate with APIs)
  async collectMentions(): Promise<void> {
    try {
      const keywords = await this.getListeningKeywords();
      const activeKeywords = keywords.filter(k => k.is_active);

      for (const keyword of activeKeywords) {
        // Simulate API calls to social platforms
        const mentions = await this.simulateAPICall(keyword);
        
        for (const mention of mentions) {
          await this.saveMention(mention);
        }
      }
    } catch (error) {
      console.error('Error collecting mentions:', error);
      throw error;
    }
  }

  // Save social mention
  private async saveMention(mentionData: Omit<SocialMention, 'id' | 'created_at' | 'user_id'>): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('social_mentions')
        .insert({
          ...mentionData,
          user_id: user.id,
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error saving mention:', error);
    }
  }

  // Get social mentions with filters
  async getMentions(filters: {
    platforms?: string[];
    sentiment?: string[];
    dateRange?: { start: string; end: string };
    keywords?: string[];
    limit?: number;
  } = {}): Promise<SocialMention[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('social_mentions')
        .select('*')
        .eq('user_id', user.id);

      if (filters.platforms && filters.platforms.length > 0) {
        query = query.in('platform', filters.platforms);
      }

      if (filters.sentiment && filters.sentiment.length > 0) {
        query = query.in('sentiment', filters.sentiment);
      }

      if (filters.dateRange) {
        query = query
          .gte('published_at', filters.dateRange.start)
          .lte('published_at', filters.dateRange.end);
      }

      const { data, error } = await query
        .order('published_at', { ascending: false })
        .limit(filters.limit || 100);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching mentions:', error);
      return [];
    }
  }

  // Get listening insights
  async getListeningInsights(dateRange?: { start: string; end: string }): Promise<ListeningInsights> {
    try {
      const mentions = await this.getMentions({ dateRange });

      const insights: ListeningInsights = {
        total_mentions: mentions.length,
        sentiment_breakdown: {
          positive: mentions.filter(m => m.sentiment === 'positive').length,
          negative: mentions.filter(m => m.sentiment === 'negative').length,
          neutral: mentions.filter(m => m.sentiment === 'neutral').length,
        },
        top_platforms: this.analyzePlatforms(mentions),
        trending_topics: this.analyzeTrendingTopics(mentions),
        influencer_mentions: this.analyzeInfluencers(mentions),
        time_analysis: this.analyzeTimeDistribution(mentions),
      };

      return insights;
    } catch (error) {
      console.error('Error getting listening insights:', error);
      return {
        total_mentions: 0,
        sentiment_breakdown: { positive: 0, negative: 0, neutral: 0 },
        top_platforms: [],
        trending_topics: [],
        influencer_mentions: [],
        time_analysis: [],
      };
    }
  }

  // Create listening alert
  async createAlert(alertData: Omit<SocialListeningAlert, 'id' | 'created_at' | 'user_id'>): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('listening_alerts')
        .insert({
          ...alertData,
          user_id: user.id,
        });

      if (error) throw error;
    } catch (error) {
      console.error('Error creating alert:', error);
    }
  }

  // Get user alerts
  async getAlerts(unreadOnly: boolean = false): Promise<SocialListeningAlert[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('listening_alerts')
        .select('*')
        .eq('user_id', user.id);

      if (unreadOnly) {
        query = query.eq('is_read', false);
      }

      const { data, error } = await query
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching alerts:', error);
      return [];
    }
  }

  // Mark alert as read
  async markAlertAsRead(alertId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('listening_alerts')
        .update({ is_read: true })
        .eq('id', alertId);

      if (error) throw error;
    } catch (error) {
      console.error('Error marking alert as read:', error);
    }
  }

  // Private helper methods
  private async simulateAPICall(keyword: ListeningKeyword): Promise<Omit<SocialMention, 'id' | 'created_at' | 'user_id'>[]> {
    // Simulate API responses - in production, integrate with:
    // - Twitter API v2
    // - Instagram Basic Display API
    // - Facebook Graph API
    // - LinkedIn API
    // - TikTok Research API
    // - Reddit API
    // - YouTube Data API

    const platforms = keyword.platforms;
    const mentions: Omit<SocialMention, 'id' | 'created_at' | 'user_id'>[] = [];

    for (const platform of platforms) {
      // Simulate 1-5 mentions per keyword per platform
      const mentionCount = Math.floor(Math.random() * 5) + 1;
      
      for (let i = 0; i < mentionCount; i++) {
        mentions.push({
          team_id: keyword.team_id,
          platform,
          mention_type: keyword.keyword_type,
          content: `Sample mention containing ${keyword.keyword} on ${platform}`,
          author: `user_${Math.floor(Math.random() * 1000)}`,
          author_followers: Math.floor(Math.random() * 10000),
          engagement_metrics: {
            likes: Math.floor(Math.random() * 100),
            shares: Math.floor(Math.random() * 50),
            comments: Math.floor(Math.random() * 25),
            reach: Math.floor(Math.random() * 1000),
          },
          sentiment: ['positive', 'negative', 'neutral'][Math.floor(Math.random() * 3)] as 'positive' | 'negative' | 'neutral',
          sentiment_score: Math.random() * 2 - 1, // -1 to 1
          keywords: [keyword.keyword],
          url: `https://${platform}.com/post/${Math.random().toString(36).substr(2, 9)}`,
          published_at: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
          processed: false,
        });
      }
    }

    return mentions;
  }

  private analyzePlatforms(mentions: SocialMention[]): Array<{ platform: string; mentions: number; sentiment_score: number }> {
    const platformStats = mentions.reduce((acc, mention) => {
      if (!acc[mention.platform]) {
        acc[mention.platform] = { mentions: 0, totalSentiment: 0 };
      }
      acc[mention.platform].mentions++;
      acc[mention.platform].totalSentiment += mention.sentiment_score;
      return acc;
    }, {} as Record<string, { mentions: number; totalSentiment: number }>);

    return Object.entries(platformStats)
      .map(([platform, stats]) => ({
        platform,
        mentions: stats.mentions,
        sentiment_score: stats.totalSentiment / stats.mentions,
      }))
      .sort((a, b) => b.mentions - a.mentions);
  }

  private analyzeTrendingTopics(mentions: SocialMention[]): Array<{ topic: string; mentions: number; growth_rate: number }> {
    const topicCounts = mentions.reduce((acc, mention) => {
      mention.keywords.forEach(keyword => {
        acc[keyword] = (acc[keyword] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(topicCounts)
      .map(([topic, mentions]) => ({
        topic,
        mentions,
        growth_rate: Math.random() * 50 - 10, // Simulate growth rate
      }))
      .sort((a, b) => b.mentions - a.mentions)
      .slice(0, 10);
  }

  private analyzeInfluencers(mentions: SocialMention[]): Array<{ author: string; followers: number; mentions: number; avg_engagement: number }> {
    const influencerStats = mentions.reduce((acc, mention) => {
      if (mention.author_followers > 1000) { // Only consider accounts with 1k+ followers
        if (!acc[mention.author]) {
          acc[mention.author] = {
            followers: mention.author_followers,
            mentions: 0,
            totalEngagement: 0,
          };
        }
        acc[mention.author].mentions++;
        acc[mention.author].totalEngagement += 
          mention.engagement_metrics.likes + 
          mention.engagement_metrics.shares + 
          mention.engagement_metrics.comments;
      }
      return acc;
    }, {} as Record<string, { followers: number; mentions: number; totalEngagement: number }>);

    return Object.entries(influencerStats)
      .map(([author, stats]) => ({
        author,
        followers: stats.followers,
        mentions: stats.mentions,
        avg_engagement: stats.totalEngagement / stats.mentions,
      }))
      .sort((a, b) => b.followers - a.followers)
      .slice(0, 10);
  }

  private analyzeTimeDistribution(mentions: SocialMention[]): Array<{ date: string; mentions: number; sentiment_score: number }> {
    const timeStats = mentions.reduce((acc, mention) => {
      const date = mention.published_at.split('T')[0];
      if (!acc[date]) {
        acc[date] = { mentions: 0, totalSentiment: 0 };
      }
      acc[date].mentions++;
      acc[date].totalSentiment += mention.sentiment_score;
      return acc;
    }, {} as Record<string, { mentions: number; totalSentiment: number }>);

    return Object.entries(timeStats)
      .map(([date, stats]) => ({
        date,
        mentions: stats.mentions,
        sentiment_score: stats.totalSentiment / stats.mentions,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
}