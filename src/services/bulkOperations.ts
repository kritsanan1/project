import { supabase } from '@/config/supabase';
import { AyrshareService } from './ayrshare';

export interface BulkOperation {
  id: string;
  user_id: string;
  team_id?: string;
  operation_type: 'bulk_post' | 'bulk_schedule' | 'bulk_delete' | 'bulk_update';
  total_items: number;
  completed_items: number;
  failed_items: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  error_details: Record<string, any>;
  results: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface BulkPostData {
  content: string;
  platforms: string[];
  mediaUrls?: string[];
  scheduleDate?: string;
  profileKey?: string;
}

export interface BulkOperationProgress {
  operationId: string;
  progress: number;
  currentItem: number;
  totalItems: number;
  status: string;
  errors: any[];
}

export class BulkOperationsService {
  private ayrshareService?: AyrshareService;

  constructor(apiKey?: string, profileKey?: string) {
    if (apiKey) {
      this.ayrshareService = new AyrshareService({ apiKey, profileKey });
    }
  }

  // Create bulk operation record
  async createBulkOperation(
    operationType: BulkOperation['operation_type'],
    totalItems: number,
    teamId?: string
  ): Promise<BulkOperation> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('bulk_operations')
        .insert({
          user_id: user.id,
          team_id: teamId,
          operation_type: operationType,
          total_items: totalItems,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error creating bulk operation:', error);
      throw error;
    }
  }

  // Update bulk operation progress
  async updateBulkOperation(
    operationId: string,
    updates: Partial<BulkOperation>
  ): Promise<void> {
    try {
      const { error } = await supabase
        .from('bulk_operations')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', operationId);

      if (error) throw error;
    } catch (error) {
      console.error('Error updating bulk operation:', error);
      throw error;
    }
  }

  // Bulk post creation
  async bulkCreatePosts(
    posts: BulkPostData[],
    teamId?: string,
    onProgress?: (progress: BulkOperationProgress) => void
  ): Promise<BulkOperation> {
    const operation = await this.createBulkOperation('bulk_post', posts.length, teamId);
    
    try {
      await this.updateBulkOperation(operation.id, { status: 'processing' });

      const results: any[] = [];
      const errors: any[] = [];
      let completed = 0;

      for (let i = 0; i < posts.length; i++) {
        const post = posts[i];
        
        try {
          // Create post in database
          const { data: dbPost, error: dbError } = await supabase
            .from('posts')
            .insert({
              user_id: operation.user_id,
              team_id: teamId,
              content: post.content,
              platforms: post.platforms,
              media_urls: post.mediaUrls || [],
              scheduled_for: post.scheduleDate,
              profile_key: post.profileKey,
              status: post.scheduleDate ? 'scheduled' : 'draft',
            })
            .select()
            .single();

          if (dbError) throw dbError;

          // If not scheduled, post immediately via Ayrshare
          if (!post.scheduleDate && this.ayrshareService) {
            const ayrshareResult = await this.ayrshareService.createPost({
              post: post.content,
              platforms: post.platforms,
              mediaUrls: post.mediaUrls,
              profileKey: post.profileKey,
            });

            if (ayrshareResult.status === 'success') {
              await supabase
                .from('posts')
                .update({
                  status: 'published',
                  ayrshare_post_id: ayrshareResult.id,
                })
                .eq('id', dbPost.id);
            }

            results.push({ postId: dbPost.id, ayrshareResult });
          } else {
            results.push({ postId: dbPost.id, status: 'scheduled' });
          }

          completed++;
        } catch (error) {
          errors.push({ index: i, error: error.message, post });
        }

        // Update progress
        if (onProgress) {
          onProgress({
            operationId: operation.id,
            progress: ((i + 1) / posts.length) * 100,
            currentItem: i + 1,
            totalItems: posts.length,
            status: 'processing',
            errors,
          });
        }
      }

      // Update final status
      const finalStatus = errors.length === 0 ? 'completed' : 
                         completed === 0 ? 'failed' : 'completed';

      await this.updateBulkOperation(operation.id, {
        status: finalStatus,
        completed_items: completed,
        failed_items: errors.length,
        results: { posts: results },
        error_details: { errors },
      });

      return { ...operation, status: finalStatus, completed_items: completed, failed_items: errors.length };
    } catch (error) {
      await this.updateBulkOperation(operation.id, {
        status: 'failed',
        error_details: { error: error.message },
      });
      throw error;
    }
  }

  // Bulk schedule posts
  async bulkSchedulePosts(
    postIds: string[],
    scheduleDate: string,
    onProgress?: (progress: BulkOperationProgress) => void
  ): Promise<BulkOperation> {
    const operation = await this.createBulkOperation('bulk_schedule', postIds.length);
    
    try {
      await this.updateBulkOperation(operation.id, { status: 'processing' });

      const results: any[] = [];
      const errors: any[] = [];
      let completed = 0;

      for (let i = 0; i < postIds.length; i++) {
        const postId = postIds[i];
        
        try {
          const { error } = await supabase
            .from('posts')
            .update({
              scheduled_for: scheduleDate,
              status: 'scheduled',
              updated_at: new Date().toISOString(),
            })
            .eq('id', postId);

          if (error) throw error;

          results.push({ postId, status: 'scheduled' });
          completed++;
        } catch (error) {
          errors.push({ postId, error: error.message });
        }

        // Update progress
        if (onProgress) {
          onProgress({
            operationId: operation.id,
            progress: ((i + 1) / postIds.length) * 100,
            currentItem: i + 1,
            totalItems: postIds.length,
            status: 'processing',
            errors,
          });
        }
      }

      const finalStatus = errors.length === 0 ? 'completed' : 
                         completed === 0 ? 'failed' : 'completed';

      await this.updateBulkOperation(operation.id, {
        status: finalStatus,
        completed_items: completed,
        failed_items: errors.length,
        results: { scheduled: results },
        error_details: { errors },
      });

      return { ...operation, status: finalStatus, completed_items: completed, failed_items: errors.length };
    } catch (error) {
      await this.updateBulkOperation(operation.id, {
        status: 'failed',
        error_details: { error: error.message },
      });
      throw error;
    }
  }

  // Bulk delete posts
  async bulkDeletePosts(
    postIds: string[],
    onProgress?: (progress: BulkOperationProgress) => void
  ): Promise<BulkOperation> {
    const operation = await this.createBulkOperation('bulk_delete', postIds.length);
    
    try {
      await this.updateBulkOperation(operation.id, { status: 'processing' });

      const results: any[] = [];
      const errors: any[] = [];
      let completed = 0;

      for (let i = 0; i < postIds.length; i++) {
        const postId = postIds[i];
        
        try {
          // Get post details for Ayrshare deletion
          const { data: post } = await supabase
            .from('posts')
            .select('ayrshare_post_id, platforms')
            .eq('id', postId)
            .single();

          // Delete from Ayrshare if published
          if (post?.ayrshare_post_id && this.ayrshareService) {
            for (const platform of post.platforms) {
              try {
                await this.ayrshareService.deletePost(post.ayrshare_post_id, platform);
              } catch (ayrshareError) {
                console.warn('Failed to delete from Ayrshare:', ayrshareError);
              }
            }
          }

          // Delete from database
          const { error } = await supabase
            .from('posts')
            .delete()
            .eq('id', postId);

          if (error) throw error;

          results.push({ postId, status: 'deleted' });
          completed++;
        } catch (error) {
          errors.push({ postId, error: error.message });
        }

        // Update progress
        if (onProgress) {
          onProgress({
            operationId: operation.id,
            progress: ((i + 1) / postIds.length) * 100,
            currentItem: i + 1,
            totalItems: postIds.length,
            status: 'processing',
            errors,
          });
        }
      }

      const finalStatus = errors.length === 0 ? 'completed' : 
                         completed === 0 ? 'failed' : 'completed';

      await this.updateBulkOperation(operation.id, {
        status: finalStatus,
        completed_items: completed,
        failed_items: errors.length,
        results: { deleted: results },
        error_details: { errors },
      });

      return { ...operation, status: finalStatus, completed_items: completed, failed_items: errors.length };
    } catch (error) {
      await this.updateBulkOperation(operation.id, {
        status: 'failed',
        error_details: { error: error.message },
      });
      throw error;
    }
  }

  // Get user's bulk operations
  async getUserBulkOperations(limit: number = 20): Promise<BulkOperation[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('bulk_operations')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching bulk operations:', error);
      return [];
    }
  }

  // Get bulk operation by ID
  async getBulkOperation(operationId: string): Promise<BulkOperation | null> {
    try {
      const { data, error } = await supabase
        .from('bulk_operations')
        .select('*')
        .eq('id', operationId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching bulk operation:', error);
      return null;
    }
  }

  // Cancel bulk operation
  async cancelBulkOperation(operationId: string): Promise<void> {
    try {
      await this.updateBulkOperation(operationId, {
        status: 'cancelled',
      });
    } catch (error) {
      console.error('Error cancelling bulk operation:', error);
      throw error;
    }
  }
}