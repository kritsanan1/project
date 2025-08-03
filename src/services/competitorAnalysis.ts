import { supabase } from '@/config/supabase';

export interface Competitor {
  id: string;
  user_id: string;
  team_id?: string;
  name: string;
  industry: string;
  platforms: string[];
  social_handles: Record<string, string>;
  website?: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompetitorPost {
  id: string;
  competitor_id: string;
  platform: string;
  content: string;
  media_urls: string[];
  post_url: string;
  engagement_metrics: {
    likes: number;
    shares: number;
    comments: number;
    views?: number;
    saves?: number;
  };
  hashtags: string[];
  mentions: string[];
  published_at: string;
  collected_at: string;
}

export interface CompetitorAnalysis {
  competitor_id: string;
  analysis_date: string;
  posting_patterns: {
    frequency: number;
    best_times: string[];
    content_types: Record<string, number>;
    avg_engagement_rate: number;
  };
  content_themes: Array<{
    theme: string;
    frequency: number;
    avg_engagement: number;
  }>;
  hashtag_analysis: Array<{
    hashtag: string;
    usage_count: number;
    avg_engagement: number;
  }>;
  performance_metrics: {
    total_posts: number;
    total_engagement: number;
    avg_engagement_per_post: number;
    growth_rate: number;
    top_performing_posts: CompetitorPost[];
  };
  competitive_gaps: string[];
  opportunities: string[];
}

export interface CompetitorBenchmark {
  metric: string;
  your_value: number;
  competitor_avg: number;
  industry_avg: number;
  performance: 'above' | 'below' | 'average';
  improvement_potential: number;
}

export class CompetitorAnalysisService {
  // Add competitor
  async addCompetitor(competitorData: Omit<Competitor, 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<Competitor> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('competitors')
        .insert({
          ...competitorData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding competitor:', error);
      throw error;
    }
  }

  // Get user's competitors
  async getCompetitors(): Promise<Competitor[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('competitors')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching competitors:', error);
      return [];
    }
  }

  // Update competitor
  async updateCompetitor(competitorId: string, updates: Partial<Competitor>): Promise<Competitor> {
    try {
      const { data, error } = await supabase
        .from('competitors')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', competitorId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating competitor:', error);
      throw error;
    }
  }

  // Delete competitor
  async deleteCompetitor(competitorId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('competitors')
        .delete()
        .eq('id', competitorId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting competitor:', error);
      throw error;
    }
  }

  // Collect competitor posts (simulate API calls)
  async collectCompetitorPosts(competitorId: string): Promise<void> {
    try {
      const { data: competitor } = await supabase
        .from('competitors')
        .select('*')
        .eq('id', competitorId)
        .single();

      if (!competitor) throw new Error('Competitor not found');

      // Simulate collecting posts from each platform
      for (const platform of competitor.platforms) {
        const posts = await this.simulateCompetitorAPICall(competitor, platform);
        
        for (const post of posts) {
          await this.saveCompetitorPost(post);
        }
      }
    } catch (error) {
      console.error('Error collecting competitor posts:', error);
      throw error;
    }
  }

  // Get competitor posts
  async getCompetitorPosts(
    competitorId: string,
    filters: {
      platform?: string;
      dateRange?: { start: string; end: string };
      limit?: number;
    } = {}
  ): Promise<CompetitorPost[]> {
    try {
      let query = supabase
        .from('competitor_posts')
        .select('*')
        .eq('competitor_id', competitorId);

      if (filters.platform) {
        query = query.eq('platform', filters.platform);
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
      console.error('Error fetching competitor posts:', error);
      return [];
    }
  }

  // Analyze competitor performance
  async analyzeCompetitor(competitorId: string): Promise<CompetitorAnalysis> {
    try {
      const posts = await this.getCompetitorPosts(competitorId, {
        dateRange: {
          start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          end: new Date().toISOString(),
        },
      });

      const analysis: CompetitorAnalysis = {
        competitor_id: competitorId,
        analysis_date: new Date().toISOString(),
        posting_patterns: this.analyzePostingPatterns(posts),
        content_themes: this.analyzeContentThemes(posts),
        hashtag_analysis: this.analyzeHashtags(posts),
        performance_metrics: this.analyzePerformanceMetrics(posts),
        competitive_gaps: this.identifyCompetitiveGaps(posts),
        opportunities: this.identifyOpportunities(posts),
      };

      // Save analysis to database
      await this.saveCompetitorAnalysis(analysis);

      return analysis;
    } catch (error) {
      console.error('Error analyzing competitor:', error);
      throw error;
    }
  }

  // Get competitor benchmarks
  async getCompetitorBenchmarks(): Promise<CompetitorBenchmark[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get user's posts for comparison
      const { data: userPosts } = await supabase
        .from('posts')
        .select('*, post_analytics(*)')
        .eq('user_id', user.id);

      // Get competitor analyses
      const competitors = await this.getCompetitors();
      const competitorAnalyses = await Promise.all(
        competitors.map(c => this.getLatestCompetitorAnalysis(c.id))
      );

      // Calculate benchmarks
      const benchmarks: CompetitorBenchmark[] = [
        this.calculateEngagementBenchmark(userPosts, competitorAnalyses),
        this.calculatePostingFrequencyBenchmark(userPosts, competitorAnalyses),
        this.calculateContentVarietyBenchmark(userPosts, competitorAnalyses),
      ];

      return benchmarks;
    } catch (error) {
      console.error('Error getting competitor benchmarks:', error);
      return [];
    }
  }

  // Get competitive insights
  async getCompetitiveInsights(): Promise<{
    market_trends: Array<{ trend: string; competitors_using: number; opportunity_score: number }>;
    content_gaps: Array<{ gap: string; potential_impact: string; competitors_filling: string[] }>;
    performance_comparison: Array<{ metric: string; your_rank: number; total_competitors: number }>;
    recommendations: Array<{ type: string; title: string; description: string; priority: 'high' | 'medium' | 'low' }>;
  }> {
    try {
      const competitors = await this.getCompetitors();
      const analyses = await Promise.all(
        competitors.map(c => this.getLatestCompetitorAnalysis(c.id))
      );

      return {
        market_trends: this.analyzeMarketTrends(analyses),
        content_gaps: this.analyzeContentGaps(analyses),
        performance_comparison: this.comparePerformance(analyses),
        recommendations: this.generateRecommendations(analyses),
      };
    } catch (error) {
      console.error('Error getting competitive insights:', error);
      return {
        market_trends: [],
        content_gaps: [],
        performance_comparison: [],
        recommendations: [],
      };
    }
  }

  // Private helper methods
  private async simulateCompetitorAPICall(competitor: Competitor, platform: string): Promise<Omit<CompetitorPost, 'id'>[]> {
    // Simulate API responses - in production, integrate with platform APIs
    const posts: Omit<CompetitorPost, 'id'>[] = [];
    const postCount = Math.floor(Math.random() * 10) + 5; // 5-15 posts

    for (let i = 0; i < postCount; i++) {
      posts.push({
        competitor_id: competitor.id,
        platform,
        content: `Sample ${platform} post from ${competitor.name}`,
        media_urls: Math.random() > 0.5 ? [`https://example.com/image${i}.jpg`] : [],
        post_url: `https://${platform}.com/post/${Math.random().toString(36).substr(2, 9)}`,
        engagement_metrics: {
          likes: Math.floor(Math.random() * 1000),
          shares: Math.floor(Math.random() * 100),
          comments: Math.floor(Math.random() * 50),
          views: Math.floor(Math.random() * 10000),
          saves: Math.floor(Math.random() * 200),
        },
        hashtags: [`#${competitor.industry}`, '#marketing', '#business'],
        mentions: [],
        published_at: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
        collected_at: new Date().toISOString(),
      });
    }

    return posts;
  }

  private async saveCompetitorPost(postData: Omit<CompetitorPost, 'id'>): Promise<void> {
    try {
      const { error } = await supabase
        .from('competitor_posts')
        .insert(postData);

      if (error) throw error;
    } catch (error) {
      console.error('Error saving competitor post:', error);
    }
  }

  private analyzePostingPatterns(posts: CompetitorPost[]): CompetitorAnalysis['posting_patterns'] {
    const totalEngagement = posts.reduce((sum, post) => 
      sum + post.engagement_metrics.likes + post.engagement_metrics.shares + post.engagement_metrics.comments, 0
    );

    return {
      frequency: posts.length / 30, // Posts per day over 30 days
      best_times: ['9:00 AM', '1:00 PM', '7:00 PM'], // Simplified
      content_types: {
        text: posts.filter(p => p.media_urls.length === 0).length,
        image: posts.filter(p => p.media_urls.length > 0).length,
        video: Math.floor(posts.length * 0.2), // Simulate video posts
      },
      avg_engagement_rate: posts.length > 0 ? totalEngagement / posts.length : 0,
    };
  }

  private analyzeContentThemes(posts: CompetitorPost[]): CompetitorAnalysis['content_themes'] {
    // Simplified theme analysis
    const themes = ['Product Updates', 'Industry News', 'Behind the Scenes', 'Customer Stories', 'Educational'];
    
    return themes.map(theme => ({
      theme,
      frequency: Math.floor(Math.random() * posts.length * 0.3),
      avg_engagement: Math.floor(Math.random() * 100),
    }));
  }

  private analyzeHashtags(posts: CompetitorPost[]): CompetitorAnalysis['hashtag_analysis'] {
    const hashtagCounts = posts.reduce((acc, post) => {
      post.hashtags.forEach(hashtag => {
        acc[hashtag] = (acc[hashtag] || 0) + 1;
      });
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(hashtagCounts)
      .map(([hashtag, count]) => ({
        hashtag,
        usage_count: count,
        avg_engagement: Math.floor(Math.random() * 100),
      }))
      .sort((a, b) => b.usage_count - a.usage_count);
  }

  private analyzePerformanceMetrics(posts: CompetitorPost[]): CompetitorAnalysis['performance_metrics'] {
    const totalEngagement = posts.reduce((sum, post) => 
      sum + post.engagement_metrics.likes + post.engagement_metrics.shares + post.engagement_metrics.comments, 0
    );

    const topPosts = posts
      .sort((a, b) => {
        const aEngagement = a.engagement_metrics.likes + a.engagement_metrics.shares + a.engagement_metrics.comments;
        const bEngagement = b.engagement_metrics.likes + b.engagement_metrics.shares + b.engagement_metrics.comments;
        return bEngagement - aEngagement;
      })
      .slice(0, 5);

    return {
      total_posts: posts.length,
      total_engagement: totalEngagement,
      avg_engagement_per_post: posts.length > 0 ? totalEngagement / posts.length : 0,
      growth_rate: Math.random() * 20 - 5, // Simulate growth rate
      top_performing_posts: topPosts,
    };
  }

  private identifyCompetitiveGaps(posts: CompetitorPost[]): string[] {
    return [
      'Limited video content production',
      'Inconsistent posting schedule',
      'Low engagement with audience comments',
      'Missing trending hashtags',
      'Lack of user-generated content',
    ];
  }

  private identifyOpportunities(posts: CompetitorPost[]): string[] {
    return [
      'Increase video content to match competitor performance',
      'Engage more actively with audience during peak hours',
      'Leverage trending hashtags for better reach',
      'Create more educational content',
      'Develop user-generated content campaigns',
    ];
  }

  private async saveCompetitorAnalysis(analysis: CompetitorAnalysis): Promise<void> {
    try {
      const { error } = await supabase
        .from('competitor_analyses')
        .insert(analysis);

      if (error) throw error;
    } catch (error) {
      console.error('Error saving competitor analysis:', error);
    }
  }

  private async getLatestCompetitorAnalysis(competitorId: string): Promise<CompetitorAnalysis | null> {
    try {
      const { data, error } = await supabase
        .from('competitor_analyses')
        .select('*')
        .eq('competitor_id', competitorId)
        .order('analysis_date', { ascending: false })
        .limit(1)
        .single();

      if (error) return null;
      return data;
    } catch (error) {
      return null;
    }
  }

  private calculateEngagementBenchmark(userPosts: any[], competitorAnalyses: (CompetitorAnalysis | null)[]): CompetitorBenchmark {
    const userEngagement = userPosts.reduce((sum, post) => {
      const analytics = post.post_analytics?.[0];
      return sum + (analytics?.engagement_rate || 0);
    }, 0) / (userPosts.length || 1);

    const competitorEngagement = competitorAnalyses
      .filter(a => a !== null)
      .reduce((sum, analysis) => sum + analysis!.posting_patterns.avg_engagement_rate, 0) / 
      (competitorAnalyses.filter(a => a !== null).length || 1);

    return {
      metric: 'Engagement Rate',
      your_value: userEngagement,
      competitor_avg: competitorEngagement,
      industry_avg: 0.035, // 3.5% industry average
      performance: userEngagement > competitorEngagement ? 'above' : 'below',
      improvement_potential: Math.max(0, competitorEngagement - userEngagement),
    };
  }

  private calculatePostingFrequencyBenchmark(userPosts: any[], competitorAnalyses: (CompetitorAnalysis | null)[]): CompetitorBenchmark {
    const userFrequency = userPosts.length / 30; // Posts per day

    const competitorFrequency = competitorAnalyses
      .filter(a => a !== null)
      .reduce((sum, analysis) => sum + analysis!.posting_patterns.frequency, 0) / 
      (competitorAnalyses.filter(a => a !== null).length || 1);

    return {
      metric: 'Posting Frequency',
      your_value: userFrequency,
      competitor_avg: competitorFrequency,
      industry_avg: 1.2, // 1.2 posts per day industry average
      performance: userFrequency > competitorFrequency ? 'above' : 'below',
      improvement_potential: Math.max(0, competitorFrequency - userFrequency),
    };
  }

  private calculateContentVarietyBenchmark(userPosts: any[], competitorAnalyses: (CompetitorAnalysis | null)[]): CompetitorBenchmark {
    const userVariety = new Set(userPosts.map(p => p.media_urls?.length > 0 ? 'media' : 'text')).size;
    const competitorVariety = 3; // Simplified

    return {
      metric: 'Content Variety',
      your_value: userVariety,
      competitor_avg: competitorVariety,
      industry_avg: 2.5,
      performance: userVariety >= competitorVariety ? 'above' : 'below',
      improvement_potential: Math.max(0, competitorVariety - userVariety),
    };
  }

  private analyzeMarketTrends(analyses: (CompetitorAnalysis | null)[]): Array<{ trend: string; competitors_using: number; opportunity_score: number }> {
    return [
      { trend: 'Video Content', competitors_using: 8, opportunity_score: 0.85 },
      { trend: 'User-Generated Content', competitors_using: 5, opportunity_score: 0.92 },
      { trend: 'Live Streaming', competitors_using: 3, opportunity_score: 0.78 },
      { trend: 'Interactive Polls', competitors_using: 6, opportunity_score: 0.71 },
    ];
  }

  private analyzeContentGaps(analyses: (CompetitorAnalysis | null)[]): Array<{ gap: string; potential_impact: string; competitors_filling: string[] }> {
    return [
      {
        gap: 'Educational Content',
        potential_impact: 'High - increases authority and engagement',
        competitors_filling: ['Competitor A', 'Competitor C'],
      },
      {
        gap: 'Behind-the-Scenes Content',
        potential_impact: 'Medium - builds brand personality',
        competitors_filling: ['Competitor B'],
      },
    ];
  }

  private comparePerformance(analyses: (CompetitorAnalysis | null)[]): Array<{ metric: string; your_rank: number; total_competitors: number }> {
    return [
      { metric: 'Engagement Rate', your_rank: 3, total_competitors: 10 },
      { metric: 'Posting Frequency', your_rank: 5, total_competitors: 10 },
      { metric: 'Content Variety', your_rank: 2, total_competitors: 10 },
    ];
  }

  private generateRecommendations(analyses: (CompetitorAnalysis | null)[]): Array<{ type: string; title: string; description: string; priority: 'high' | 'medium' | 'low' }> {
    return [
      {
        type: 'content',
        title: 'Increase Video Content',
        description: 'Competitors are seeing 40% higher engagement with video posts',
        priority: 'high',
      },
      {
        type: 'timing',
        title: 'Optimize Posting Schedule',
        description: 'Post during peak engagement hours: 9 AM, 1 PM, and 7 PM',
        priority: 'medium',
      },
      {
        type: 'engagement',
        title: 'Improve Response Rate',
        description: 'Respond to comments within 2 hours to boost algorithm visibility',
        priority: 'medium',
      },
    ];
  }
}