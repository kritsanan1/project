import { supabase } from '@/config/supabase';

export interface AISuggestion {
  id?: string;
  post_id?: string;
  user_id: string;
  suggestion_type: 'content' | 'hashtags' | 'timing' | 'optimization';
  original_content?: string;
  suggested_content: string;
  confidence_score?: number;
  is_applied: boolean;
  created_at?: string;
}

export class AIService {
  // Generate content suggestions based on historical data and trends
  async generateContentSuggestions(
    originalContent: string,
    platforms: string[],
    userId: string
  ): Promise<AISuggestion[]> {
    try {
      // Get user's historical posts for context
      const { data: historicalPosts } = await supabase
        .from('posts')
        .select('content, engagement_score, platforms')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(10);

      const suggestions: AISuggestion[] = [];

      // Content optimization suggestions
      const contentSuggestion = this.generateContentOptimization(originalContent, platforms);
      if (contentSuggestion) {
        suggestions.push({
          user_id: userId,
          suggestion_type: 'content',
          original_content: originalContent,
          suggested_content: contentSuggestion,
          confidence_score: 0.85,
          is_applied: false,
        });
      }

      // Hashtag suggestions
      const hashtagSuggestion = this.generateHashtagSuggestions(originalContent, platforms);
      if (hashtagSuggestion) {
        suggestions.push({
          user_id: userId,
          suggestion_type: 'hashtags',
          original_content: originalContent,
          suggested_content: hashtagSuggestion,
          confidence_score: 0.75,
          is_applied: false,
        });
      }

      // Timing suggestions
      const timingSuggestion = this.generateTimingSuggestions(platforms, historicalPosts);
      if (timingSuggestion) {
        suggestions.push({
          user_id: userId,
          suggestion_type: 'timing',
          suggested_content: timingSuggestion,
          confidence_score: 0.70,
          is_applied: false,
        });
      }

      return suggestions;
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
      return [];
    }
  }

  private generateContentOptimization(content: string, platforms: string[]): string | null {
    const suggestions = [];

    // Check content length for different platforms
    if (platforms.includes('x') && content.length > 280) {
      suggestions.push('Consider shortening for Twitter/X (280 char limit)');
    }

    // Suggest adding call-to-action
    if (!this.hasCallToAction(content)) {
      suggestions.push('Add a call-to-action to increase engagement');
    }

    // Suggest adding emojis if none present
    if (!this.hasEmojis(content)) {
      suggestions.push('Consider adding relevant emojis to make the post more engaging');
    }

    // Suggest questions for engagement
    if (!content.includes('?')) {
      suggestions.push('Consider adding a question to encourage comments');
    }

    return suggestions.length > 0 ? suggestions.join('. ') : null;
  }

  private generateHashtagSuggestions(content: string, platforms: string[]): string | null {
    const keywords = this.extractKeywords(content);
    const hashtags = [];

    // Generate hashtags based on content keywords
    keywords.forEach(keyword => {
      hashtags.push(`#${keyword.toLowerCase().replace(/\s+/g, '')}`);
    });

    // Add platform-specific trending hashtags
    if (platforms.includes('instagram')) {
      hashtags.push('#instagood', '#photooftheday');
    }
    if (platforms.includes('linkedin')) {
      hashtags.push('#professional', '#networking');
    }
    if (platforms.includes('tiktok')) {
      hashtags.push('#fyp', '#viral');
    }

    // Limit to 5-8 hashtags for optimal performance
    const selectedHashtags = hashtags.slice(0, Math.min(8, hashtags.length));
    
    return selectedHashtags.length > 0 ? selectedHashtags.join(' ') : null;
  }

  private generateTimingSuggestions(platforms: string[], historicalPosts: any[]): string | null {
    const suggestions = [];

    // Analyze historical performance by time
    const bestTimes = this.analyzeBestPostingTimes(historicalPosts);

    if (platforms.includes('facebook')) {
      suggestions.push('Facebook: Best times are 1-3 PM on weekdays');
    }
    if (platforms.includes('instagram')) {
      suggestions.push('Instagram: Peak engagement at 11 AM - 1 PM and 7-9 PM');
    }
    if (platforms.includes('linkedin')) {
      suggestions.push('LinkedIn: Tuesday-Thursday, 8-10 AM for professional content');
    }
    if (platforms.includes('x')) {
      suggestions.push('Twitter/X: 9 AM and 7-9 PM for maximum visibility');
    }

    return suggestions.length > 0 ? suggestions.join('. ') : null;
  }

  private hasCallToAction(content: string): boolean {
    const ctaWords = ['click', 'visit', 'check out', 'learn more', 'sign up', 'download', 'subscribe', 'follow', 'share', 'comment'];
    return ctaWords.some(word => content.toLowerCase().includes(word));
  }

  private hasEmojis(content: string): boolean {
    const emojiRegex = /[\u{1F600}-\u{1F64F}]|[\u{1F300}-\u{1F5FF}]|[\u{1F680}-\u{1F6FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/u;
    return emojiRegex.test(content);
  }

  private extractKeywords(content: string): string[] {
    // Simple keyword extraction - in production, use more sophisticated NLP
    const words = content.toLowerCase().split(/\s+/);
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were'];
    
    return words
      .filter(word => word.length > 3 && !stopWords.includes(word))
      .filter(word => /^[a-zA-Z]+$/.test(word))
      .slice(0, 5); // Top 5 keywords
  }

  private analyzeBestPostingTimes(historicalPosts: any[]): any {
    // Analyze historical posts to find best performing times
    // This is a simplified version - in production, use more sophisticated analysis
    return {
      bestHour: 14, // 2 PM
      bestDay: 'Tuesday',
      avgEngagement: 0.05
    };
  }

  // Save AI suggestions to database
  async saveSuggestions(suggestions: AISuggestion[]): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_suggestions')
        .insert(suggestions);

      if (error) throw error;
    } catch (error) {
      console.error('Error saving AI suggestions:', error);
      throw error;
    }
  }

  // Get AI suggestions for a user
  async getUserSuggestions(userId: string, limit: number = 10): Promise<AISuggestion[]> {
    try {
      const { data, error } = await supabase
        .from('ai_suggestions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching AI suggestions:', error);
      return [];
    }
  }

  // Apply AI suggestion
  async applySuggestion(suggestionId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('ai_suggestions')
        .update({ is_applied: true })
        .eq('id', suggestionId);

      if (error) throw error;
    } catch (error) {
      console.error('Error applying AI suggestion:', error);
      throw error;
    }
  }
}