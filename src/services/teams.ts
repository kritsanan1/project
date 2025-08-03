import { supabase } from '@/config/supabase';

export interface Team {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  settings: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  team_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'editor' | 'viewer';
  permissions: Record<string, any>;
  invited_by?: string;
  invited_at: string;
  joined_at?: string;
  status: 'pending' | 'active' | 'inactive';
  created_at: string;
}

export interface TeamInvitation {
  email: string;
  role: 'admin' | 'editor' | 'viewer';
  permissions?: Record<string, any>;
}

export class TeamsService {
  // Create a new team
  async createTeam(teamData: Omit<Team, 'id' | 'created_at' | 'updated_at' | 'owner_id'>): Promise<Team> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('teams')
        .insert({
          ...teamData,
          owner_id: user.id,
        })
        .select()
        .single();

      if (error) throw error;

      // Add owner as team member
      await this.addTeamMember(data.id, {
        user_id: user.id,
        role: 'owner',
        status: 'active',
        joined_at: new Date().toISOString(),
      });

      return data;
    } catch (error) {
      console.error('Error creating team:', error);
      throw error;
    }
  }

  // Get user's teams
  async getUserTeams(): Promise<Team[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('teams')
        .select(`
          *,
          team_members!inner(role, status)
        `)
        .eq('team_members.user_id', user.id)
        .eq('team_members.status', 'active');

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching user teams:', error);
      return [];
    }
  }

  // Get team details with members
  async getTeamDetails(teamId: string): Promise<Team & { members: TeamMember[] }> {
    try {
      const { data: team, error: teamError } = await supabase
        .from('teams')
        .select('*')
        .eq('id', teamId)
        .single();

      if (teamError) throw teamError;

      const { data: members, error: membersError } = await supabase
        .from('team_members')
        .select(`
          *,
          user:auth.users(email)
        `)
        .eq('team_id', teamId);

      if (membersError) throw membersError;

      return {
        ...team,
        members: members || [],
      };
    } catch (error) {
      console.error('Error fetching team details:', error);
      throw error;
    }
  }

  // Add team member
  async addTeamMember(teamId: string, memberData: Partial<TeamMember>): Promise<TeamMember> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('team_members')
        .insert({
          team_id: teamId,
          invited_by: user.id,
          ...memberData,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding team member:', error);
      throw error;
    }
  }

  // Invite user to team by email
  async inviteUserToTeam(teamId: string, invitation: TeamInvitation): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Check if user exists
      const { data: existingUser } = await supabase
        .from('auth.users')
        .select('id')
        .eq('email', invitation.email)
        .single();

      if (existingUser) {
        // User exists, add directly to team
        await this.addTeamMember(teamId, {
          user_id: existingUser.id,
          role: invitation.role,
          permissions: invitation.permissions || {},
          status: 'pending',
        });
      } else {
        // User doesn't exist, send invitation email
        // This would typically integrate with an email service
        console.log('Sending invitation email to:', invitation.email);
        
        // For now, we'll create a pending invitation record
        await this.addTeamMember(teamId, {
          role: invitation.role,
          permissions: invitation.permissions || {},
          status: 'pending',
        });
      }
    } catch (error) {
      console.error('Error inviting user to team:', error);
      throw error;
    }
  }

  // Update team member role
  async updateTeamMemberRole(memberId: string, role: TeamMember['role']): Promise<void> {
    try {
      const { error } = await supabase
        .from('team_members')
        .update({ role })
        .eq('id', memberId);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating team member role:', error);
      throw error;
    }
  }

  // Remove team member
  async removeTeamMember(memberId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('team_members')
        .delete()
        .eq('id', memberId);

      if (error) throw error;
    } catch (error) {
      console.error('Error removing team member:', error);
      throw error;
    }
  }

  // Update team
  async updateTeam(teamId: string, updates: Partial<Team>): Promise<Team> {
    try {
      const { data, error } = await supabase
        .from('teams')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', teamId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error updating team:', error);
      throw error;
    }
  }

  // Delete team
  async deleteTeam(teamId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('teams')
        .delete()
        .eq('id', teamId);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting team:', error);
      throw error;
    }
  }

  // Check user permissions in team
  async getUserPermissions(teamId: string): Promise<{ role: string; permissions: Record<string, any> } | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('team_members')
        .select('role, permissions')
        .eq('team_id', teamId)
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();

      if (error) return null;
      return data;
    } catch (error) {
      console.error('Error checking user permissions:', error);
      return null;
    }
  }
}