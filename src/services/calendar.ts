import { supabase } from '@/config/supabase';

export interface CalendarEvent {
  id: string;
  team_id?: string;
  user_id: string;
  title: string;
  description?: string;
  event_type: 'post' | 'campaign' | 'milestone' | 'reminder';
  start_date: string;
  end_date?: string;
  all_day: boolean;
  platforms: string[];
  status: 'planned' | 'in_progress' | 'completed' | 'cancelled';
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CalendarFilters {
  startDate?: string;
  endDate?: string;
  eventTypes?: string[];
  platforms?: string[];
  status?: string[];
  teamId?: string;
}

export class CalendarService {
  // Create calendar event
  async createEvent(eventData: Omit<CalendarEvent, 'id' | 'created_at' | 'updated_at' | 'user_id'>): Promise<CalendarEvent> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('content_calendar')
        .insert({
          ...eventData,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw error;
    }
  }

  // Get calendar events with filters
  async getEvents(filters: CalendarFilters = {}): Promise<CalendarEvent[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('content_calendar')
        .select('*')
        .or(`user_id.eq.${user.id},team_id.in.(${await this.getUserTeamIds()})`);

      // Apply filters
      if (filters.startDate) {
        query = query.gte('start_date', filters.startDate);
      }
      if (filters.endDate) {
        query = query.lte('start_date', filters.endDate);
      }
      if (filters.eventTypes && filters.eventTypes.length > 0) {
        query = query.in('event_type', filters.eventTypes);
      }
      if (filters.status && filters.status.length > 0) {
        query = query.in('status', filters.status);
      }
      if (filters.teamId) {
        query = query.eq('team_id', filters.teamId);
      }

      const { data, error } = await query.order('start_date', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      return [];
    }
  }

  // Update calendar event
  async updateEvent(eventId: string, updates: Partial<CalendarEvent>): Promise<CalendarEvent> {
    try {
      const { data, error } = await supabase
        .from('content_calendar')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw error;
    }
  }

  // Delete calendar event
  async deleteEvent(eventId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('content_calendar')
        .delete()
        .eq('id', eventId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw error;
    }
  }

  // Get events for a specific date range
  async getEventsForDateRange(startDate: string, endDate: string): Promise<CalendarEvent[]> {
    return this.getEvents({ startDate, endDate });
  }

  // Get upcoming events
  async getUpcomingEvents(limit: number = 10): Promise<CalendarEvent[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('content_calendar')
        .select('*')
        .or(`user_id.eq.${user.id},team_id.in.(${await this.getUserTeamIds()})`)
        .gte('start_date', new Date().toISOString())
        .order('start_date', { ascending: true })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching upcoming events:', error);
      return [];
    }
  }

  // Convert post to calendar event
  async createEventFromPost(postData: any): Promise<CalendarEvent> {
    return this.createEvent({
      title: `Post: ${postData.content.substring(0, 50)}...`,
      description: postData.content,
      event_type: 'post',
      start_date: postData.scheduled_for || new Date().toISOString(),
      all_day: false,
      platforms: postData.platforms || [],
      status: 'planned',
      metadata: {
        post_id: postData.id,
        platforms: postData.platforms,
      },
      team_id: postData.team_id,
    });
  }

  // Get calendar statistics
  async getCalendarStats(teamId?: string): Promise<{
    totalEvents: number;
    upcomingEvents: number;
    completedEvents: number;
    eventsByType: Record<string, number>;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      let query = supabase
        .from('content_calendar')
        .select('event_type, status')
        .or(`user_id.eq.${user.id},team_id.in.(${await this.getUserTeamIds()})`);

      if (teamId) {
        query = query.eq('team_id', teamId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const events = data || [];
      const now = new Date().toISOString();

      return {
        totalEvents: events.length,
        upcomingEvents: events.filter(e => e.status === 'planned').length,
        completedEvents: events.filter(e => e.status === 'completed').length,
        eventsByType: events.reduce((acc, event) => {
          acc[event.event_type] = (acc[event.event_type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
      };
    } catch (error) {
      console.error('Error fetching calendar stats:', error);
      return {
        totalEvents: 0,
        upcomingEvents: 0,
        completedEvents: 0,
        eventsByType: {},
      };
    }
  }

  // Helper method to get user's team IDs
  private async getUserTeamIds(): Promise<string> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return '';

      const { data, error } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('user_id', user.id)
        .eq('status', 'active');

      if (error) return '';
      return data.map(tm => tm.team_id).join(',') || '';
    } catch (error) {
      return '';
    }
  }
}