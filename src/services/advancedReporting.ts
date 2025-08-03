import { supabase } from '@/config/supabase';
import { format, subDays, startOfMonth, endOfMonth, startOfWeek, endOfWeek } from 'date-fns';

export interface ReportConfig {
  id: string;
  user_id: string;
  team_id?: string;
  name: string;
  description?: string;
  report_type: 'performance' | 'competitor' | 'social_listening' | 'roi' | 'custom';
  metrics: string[];
  filters: {
    date_range: { start: string; end: string };
    platforms: string[];
    content_types: string[];
    campaigns?: string[];
    competitors?: string[];
  };
  visualization_config: {
    chart_types: Record<string, string>;
    layout: string;
    colors: string[];
  };
  schedule: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'on_demand';
    recipients: string[];
    format: 'pdf' | 'excel' | 'dashboard';
  };
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReportData {
  id: string;
  config_id: string;
  generated_at: string;
  data: {
    summary: Record<string, any>;
    metrics: Array<{
      name: string;
      value: number;
      change: number;
      trend: 'up' | 'down' | 'stable';
    }>;
    charts: Array<{
      type: string;
      title: string;
      data: any[];
      config: Record<string, any>;
    }>;
    insights: Array<{
      type: 'positive' | 'negative' | 'neutral' | 'opportunity';
      title: string;
      description: string;
      impact: 'high' | 'medium' | 'low';
      recommendation?: string;
    }>;
    tables: Array<{
      title: string;
      headers: string[];
      rows: any[][];
    }>;
  };
  file_url?: string;
  status: 'generating' | 'completed' | 'failed';
}

export interface CustomMetric {
  id: string;
  user_id: string;
  name: string;
  description: string;
  formula: string;
  data_sources: string[];
  calculation_type: 'sum' | 'average' | 'ratio' | 'custom';
  is_active: boolean;
  created_at: string;
}

export interface ROIAnalysis {
  campaign_name: string;
  investment: number;
  revenue: number;
  roi_percentage: number;
  cost_per_engagement: number;
  cost_per_click: number;
  conversion_rate: number;
  lifetime_value: number;
  attribution_model: 'first_touch' | 'last_touch' | 'multi_touch';
}

export class AdvancedReportingService {
  // Create report configuration
  async createReportConfig(configData: Omit<ReportConfig, 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<ReportConfig> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('report_configs')
        .insert({
          ...configData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating report config:', error);
      throw error;
    }
  }

  // Get user's report configurations
  async getReportConfigs(): Promise<ReportConfig[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('report_configs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching report configs:', error);
      return [];
    }
  }

  // Generate report
  async generateReport(configId: string): Promise<ReportData> {
    try {
      const { data: config } = await supabase
        .from('report_configs')
        .select('*')
        .eq('id', configId)
        .single();

      if (!config) throw new Error('Report configuration not found');

      // Create report record
      const { data: report, error: reportError } = await supabase
        .from('reports')
        .insert({
          config_id: configId,
          status: 'generating',
        })
        .select()
        .single();

      if (reportError) throw reportError;

      try {
        // Generate report data based on configuration
        const reportData = await this.buildReportData(config);

        // Update report with generated data
        const { data: updatedReport, error: updateError } = await supabase
          .from('reports')
          .update({
            data: reportData,
            status: 'completed',
          })
          .eq('id', report.id)
          .select()
          .single();

        if (updateError) throw updateError;

        return updatedReport;
      } catch (error) {
        // Mark report as failed
        await supabase
          .from('reports')
          .update({ status: 'failed' })
          .eq('id', report.id);
        
        throw error;
      }
    } catch (error) {
      console.error('Error generating report:', error);
      throw error;
    }
  }

  // Get performance report
  async getPerformanceReport(dateRange: { start: string; end: string }, platforms?: string[]): Promise<any> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get posts data
      let postsQuery = supabase
        .from('posts')
        .select(`
          *,
          post_analytics(*)
        `)
        .eq('user_id', user.id)
        .gte('created_at', dateRange.start)
        .lte('created_at', dateRange.end);

      if (platforms && platforms.length > 0) {
        postsQuery = postsQuery.overlaps('platforms', platforms);
      }

      const { data: posts, error: postsError } = await postsQuery;
      if (postsError) throw postsError;

      // Calculate metrics
      const totalPosts = posts?.length || 0;
      const totalEngagement = posts?.reduce((sum, post) => {
        return sum + (post.post_analytics?.reduce((s: number, a: any) => s + a.likes + a.shares + a.comments, 0) || 0);
      }, 0) || 0;

      const totalReach = posts?.reduce((sum, post) => sum + (post.reach || 0), 0) || 0;
      const totalImpressions = posts?.reduce((sum, post) => sum + (post.impressions || 0), 0) || 0;

      // Platform breakdown
      const platformMetrics = this.calculatePlatformMetrics(posts || []);

      // Time series data
      const timeSeriesData = this.generateTimeSeriesData(posts || [], dateRange);

      // Top performing posts
      const topPosts = this.getTopPerformingPosts(posts || []);

      return {
        summary: {
          total_posts: totalPosts,
          total_engagement: totalEngagement,
          total_reach: totalReach,
          total_impressions: totalImpressions,
          avg_engagement_rate: totalPosts > 0 ? totalEngagement / totalPosts : 0,
        },
        platform_metrics: platformMetrics,
        time_series: timeSeriesData,
        top_posts: topPosts,
        insights: this.generatePerformanceInsights(posts || []),
      };
    } catch (error) {
      console.error('Error getting performance report:', error);
      throw error;
    }
  }

  // Get ROI analysis
  async getROIAnalysis(campaigns?: string[]): Promise<ROIAnalysis[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Get campaign data (simplified - in production, integrate with ad platforms)
      const { data: campaignData } = await supabase
        .from('campaigns')
        .select('*')
        .eq('user_id', user.id);

      if (!campaignData) return [];

      return campaignData.map(campaign => ({
        campaign_name: campaign.name,
        investment: campaign.budget || 0,
        revenue: campaign.revenue || 0,
        roi_percentage: campaign.revenue && campaign.budget ? 
          ((campaign.revenue - campaign.budget) / campaign.budget) * 100 : 0,
        cost_per_engagement: campaign.total_engagement ? 
          campaign.budget / campaign.total_engagement : 0,
        cost_per_click: campaign.total_clicks ? 
          campaign.budget / campaign.total_clicks : 0,
        conversion_rate: campaign.conversions && campaign.total_clicks ? 
          (campaign.conversions / campaign.total_clicks) * 100 : 0,
        lifetime_value: campaign.customer_lifetime_value || 0,
        attribution_model: campaign.attribution_model || 'last_touch',
      }));
    } catch (error) {
      console.error('Error getting ROI analysis:', error);
      return [];
    }
  }

  // Create custom metric
  async createCustomMetric(metricData: Omit<CustomMetric, 'id' | 'created_at' | 'user_id'>): Promise<CustomMetric> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('custom_metrics')
        .insert({
          ...metricData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating custom metric:', error);
      throw error;
    }
  }

  // Calculate custom metric value
  async calculateCustomMetric(metricId: string, dateRange: { start: string; end: string }): Promise<number> {
    try {
      const { data: metric } = await supabase
        .from('custom_metrics')
        .select('*')
        .eq('id', metricId)
        .single();

      if (!metric) throw new Error('Custom metric not found');

      // Simplified calculation - in production, implement formula parser
      switch (metric.calculation_type) {
        case 'sum':
          return this.calculateSum(metric.data_sources, dateRange);
        case 'average':
          return this.calculateAverage(metric.data_sources, dateRange);
        case 'ratio':
          return this.calculateRatio(metric.formula, dateRange);
        default:
          return 0;
      }
    } catch (error) {
      console.error('Error calculating custom metric:', error);
      return 0;
    }
  }

  // Export report to PDF
  async exportReportToPDF(reportId: string): Promise<string> {
    try {
      // In production, integrate with PDF generation service
      // For now, return a mock URL
      const mockPdfUrl = `https://example.com/reports/${reportId}.pdf`;
      
      // Update report with file URL
      await supabase
        .from('reports')
        .update({ file_url: mockPdfUrl })
        .eq('id', reportId);

      return mockPdfUrl;
    } catch (error) {
      console.error('Error exporting report to PDF:', error);
      throw error;
    }
  }

  // Schedule automated report
  async scheduleReport(configId: string): Promise<void> {
    try {
      const { data: config } = await supabase
        .from('report_configs')
        .select('*')
        .eq('id', configId)
        .single();

      if (!config) throw new Error('Report configuration not found');

      // In production, integrate with job scheduler (e.g., cron, AWS Lambda)
      console.log(`Scheduling ${config.schedule.frequency} report: ${config.name}`);
      
      // Create scheduled job record
      await supabase
        .from('scheduled_jobs')
        .insert({
          job_type: 'report_generation',
          config_id: configId,
          frequency: config.schedule.frequency,
          next_run: this.calculateNextRun(config.schedule.frequency),
          is_active: true,
        });
    } catch (error) {
      console.error('Error scheduling report:', error);
      throw error;
    }
  }

  // Get report insights using AI
  async getReportInsights(reportData: any): Promise<Array<{
    type: 'positive' | 'negative' | 'neutral' | 'opportunity';
    title: string;
    description: string;
    impact: 'high' | 'medium' | 'low';
    recommendation?: string;
  }>> {
    try {
      // AI-powered insights generation
      const insights = [];

      // Engagement analysis
      if (reportData.summary.avg_engagement_rate > 0.05) {
        insights.push({
          type: 'positive' as const,
          title: 'Strong Engagement Performance',
          description: `Your average engagement rate of ${(reportData.summary.avg_engagement_rate * 100).toFixed(2)}% is above industry average.`,
          impact: 'high' as const,
        });
      } else {
        insights.push({
          type: 'opportunity' as const,
          title: 'Engagement Improvement Opportunity',
          description: 'Your engagement rate is below industry benchmarks.',
          impact: 'high' as const,
          recommendation: 'Consider posting more interactive content and engaging with your audience more frequently.',
        });
      }

      // Posting consistency
      const postingConsistency = this.analyzePostingConsistency(reportData.time_series);
      if (postingConsistency < 0.7) {
        insights.push({
          type: 'negative' as const,
          title: 'Inconsistent Posting Schedule',
          description: 'Your posting frequency varies significantly over time.',
          impact: 'medium' as const,
          recommendation: 'Maintain a consistent posting schedule to improve audience engagement and algorithm performance.',
        });
      }

      // Platform performance
      const bestPlatform = this.identifyBestPerformingPlatform(reportData.platform_metrics);
      if (bestPlatform) {
        insights.push({
          type: 'positive' as const,
          title: `${bestPlatform} is Your Top Platform`,
          description: `${bestPlatform} shows the highest engagement rates in your content mix.`,
          impact: 'medium' as const,
          recommendation: `Consider allocating more resources to ${bestPlatform} content creation.`,
        });
      }

      return insights;
    } catch (error) {
      console.error('Error generating report insights:', error);
      return [];
    }
  }

  // Private helper methods
  private async buildReportData(config: ReportConfig): Promise<any> {
    const reportData = {
      summary: {},
      metrics: [],
      charts: [],
      insights: [],
      tables: [],
    };

    switch (config.report_type) {
      case 'performance':
        const performanceData = await this.getPerformanceReport(config.filters.date_range, config.filters.platforms);
        reportData.summary = performanceData.summary;
        reportData.charts = this.generatePerformanceCharts(performanceData);
        reportData.insights = await this.getReportInsights(performanceData);
        break;

      case 'competitor':
        // Implement competitor report data
        break;

      case 'social_listening':
        // Implement social listening report data
        break;

      case 'roi':
        const roiData = await this.getROIAnalysis();
        reportData.summary = this.calculateROISummary(roiData);
        reportData.charts = this.generateROICharts(roiData);
        break;

      default:
        break;
    }

    return reportData;
  }

  private calculatePlatformMetrics(posts: any[]): Record<string, any> {
    const platformStats: Record<string, any> = {};

    posts.forEach(post => {
      post.platforms?.forEach((platform: string) => {
        if (!platformStats[platform]) {
          platformStats[platform] = {
            posts: 0,
            engagement: 0,
            reach: 0,
            impressions: 0,
          };
        }

        platformStats[platform].posts++;
        platformStats[platform].engagement += post.post_analytics?.reduce((sum: number, a: any) => 
          sum + a.likes + a.shares + a.comments, 0) || 0;
        platformStats[platform].reach += post.reach || 0;
        platformStats[platform].impressions += post.impressions || 0;
      });
    });

    return platformStats;
  }

  private generateTimeSeriesData(posts: any[], dateRange: { start: string; end: string }): any[] {
    const timeSeriesData: Record<string, any> = {};
    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);

    // Initialize all dates in range
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateKey = format(d, 'yyyy-MM-dd');
      timeSeriesData[dateKey] = {
        date: dateKey,
        posts: 0,
        engagement: 0,
        reach: 0,
        impressions: 0,
      };
    }

    // Populate with actual data
    posts.forEach(post => {
      const dateKey = format(new Date(post.created_at), 'yyyy-MM-dd');
      if (timeSeriesData[dateKey]) {
        timeSeriesData[dateKey].posts++;
        timeSeriesData[dateKey].engagement += post.post_analytics?.reduce((sum: number, a: any) => 
          sum + a.likes + a.shares + a.comments, 0) || 0;
        timeSeriesData[dateKey].reach += post.reach || 0;
        timeSeriesData[dateKey].impressions += post.impressions || 0;
      }
    });

    return Object.values(timeSeriesData);
  }

  private getTopPerformingPosts(posts: any[]): any[] {
    return posts
      .map(post => ({
        ...post,
        total_engagement: post.post_analytics?.reduce((sum: number, a: any) => 
          sum + a.likes + a.shares + a.comments, 0) || 0,
      }))
      .sort((a, b) => b.total_engagement - a.total_engagement)
      .slice(0, 10);
  }

  private generatePerformanceInsights(posts: any[]): any[] {
    const insights = [];

    // Best performing content type
    const contentTypes = posts.reduce((acc, post) => {
      const type = post.media_urls?.length > 0 ? 'media' : 'text';
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    const bestContentType = Object.entries(contentTypes)
      .sort(([,a], [,b]) => (b as number) - (a as number))[0];

    if (bestContentType) {
      insights.push({
        type: 'positive',
        title: `${bestContentType[0]} Content Performs Best`,
        description: `${bestContentType[0]} posts make up ${((bestContentType[1] as number) / posts.length * 100).toFixed(1)}% of your content.`,
        impact: 'medium',
      });
    }

    return insights;
  }

  private generatePerformanceCharts(data: any): any[] {
    return [
      {
        type: 'line',
        title: 'Engagement Over Time',
        data: data.time_series,
        config: {
          xAxis: 'date',
          yAxis: 'engagement',
          color: '#3B82F6',
        },
      },
      {
        type: 'bar',
        title: 'Platform Performance',
        data: Object.entries(data.platform_metrics).map(([platform, metrics]: [string, any]) => ({
          platform,
          engagement: metrics.engagement,
        })),
        config: {
          xAxis: 'platform',
          yAxis: 'engagement',
          color: '#10B981',
        },
      },
    ];
  }

  private calculateROISummary(roiData: ROIAnalysis[]): any {
    const totalInvestment = roiData.reduce((sum, campaign) => sum + campaign.investment, 0);
    const totalRevenue = roiData.reduce((sum, campaign) => sum + campaign.revenue, 0);
    const avgROI = roiData.reduce((sum, campaign) => sum + campaign.roi_percentage, 0) / roiData.length;

    return {
      total_investment: totalInvestment,
      total_revenue: totalRevenue,
      total_roi: totalRevenue > 0 ? ((totalRevenue - totalInvestment) / totalInvestment) * 100 : 0,
      avg_roi: avgROI,
      campaigns_count: roiData.length,
    };
  }

  private generateROICharts(roiData: ROIAnalysis[]): any[] {
    return [
      {
        type: 'bar',
        title: 'ROI by Campaign',
        data: roiData.map(campaign => ({
          campaign: campaign.campaign_name,
          roi: campaign.roi_percentage,
        })),
        config: {
          xAxis: 'campaign',
          yAxis: 'roi',
          color: '#F59E0B',
        },
      },
    ];
  }

  private calculateSum(dataSources: string[], dateRange: { start: string; end: string }): number {
    // Simplified implementation
    return Math.floor(Math.random() * 1000);
  }

  private calculateAverage(dataSources: string[], dateRange: { start: string; end: string }): number {
    // Simplified implementation
    return Math.floor(Math.random() * 100);
  }

  private calculateRatio(formula: string, dateRange: { start: string; end: string }): number {
    // Simplified implementation
    return Math.random();
  }

  private calculateNextRun(frequency: string): string {
    const now = new Date();
    switch (frequency) {
      case 'daily':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
      case 'weekly':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      case 'monthly':
        return new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();
      case 'quarterly':
        return new Date(now.getFullYear(), now.getMonth() + 3, now.getDate()).toISOString();
      default:
        return now.toISOString();
    }
  }

  private analyzePostingConsistency(timeSeriesData: any[]): number {
    if (timeSeriesData.length === 0) return 0;

    const postCounts = timeSeriesData.map(d => d.posts);
    const avg = postCounts.reduce((sum, count) => sum + count, 0) / postCounts.length;
    const variance = postCounts.reduce((sum, count) => sum + Math.pow(count - avg, 2), 0) / postCounts.length;
    const stdDev = Math.sqrt(variance);

    // Return consistency score (0-1, where 1 is perfectly consistent)
    return avg > 0 ? Math.max(0, 1 - (stdDev / avg)) : 0;
  }

  private identifyBestPerformingPlatform(platformMetrics: Record<string, any>): string | null {
    let bestPlatform = null;
    let bestEngagementRate = 0;

    Object.entries(platformMetrics).forEach(([platform, metrics]) => {
      const engagementRate = metrics.posts > 0 ? metrics.engagement / metrics.posts : 0;
      if (engagementRate > bestEngagementRate) {
        bestEngagementRate = engagementRate;
        bestPlatform = platform;
      }
    });

    return bestPlatform;
  }
}