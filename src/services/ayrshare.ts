interface AyrshareConfig {
  apiKey: string;
  profileKey?: string;
}

interface PostData {
  post: string;
  platforms: string[];
  mediaUrls?: string[];
  scheduleDate?: string;
  profileKey?: string;
}

interface AyrshareResponse {
  status: string;
  id?: string;
  errors?: any[];
  warnings?: any[];
  refId?: string;
}

export class AyrshareService {
  private apiKey: string;
  private profileKey?: string;
  private baseUrl = 'https://api.ayrshare.com/api';

  constructor(config: AyrshareConfig) {
    this.apiKey = config.apiKey;
    this.profileKey = config.profileKey;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Authorization': `Bearer ${this.apiKey}`,
      'Content-Type': 'application/json',
      'Accept-Encoding': 'deflate, gzip, br',
    };

    if (this.profileKey) {
      headers['Profile-Key'] = this.profileKey;
    }

    return headers;
  }

  async createPost(postData: PostData): Promise<AyrshareResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/post`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(postData),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating post:', error);
      throw error;
    }
  }

  async getPostHistory(lastDays: number = 30): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/history?lastDays=${lastDays}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching post history:', error);
      throw error;
    }
  }

  async getAnalytics(postId?: string): Promise<any> {
    try {
      const url = postId 
        ? `${this.baseUrl}/analytics/post/${postId}`
        : `${this.baseUrl}/analytics`;

      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching analytics:', error);
      throw error;
    }
  }

  async deletePost(postId: string, platform: string): Promise<AyrshareResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/delete`, {
        method: 'DELETE',
        headers: this.getHeaders(),
        body: JSON.stringify({
          id: postId,
          platform: platform,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error deleting post:', error);
      throw error;
    }
  }

  async uploadMedia(file: File): Promise<any> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const headers = this.getHeaders();
      delete headers['Content-Type']; // Let browser set content-type for FormData

      const response = await fetch(`${this.baseUrl}/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error uploading media:', error);
      throw error;
    }
  }
}

// Platform configurations
export const SUPPORTED_PLATFORMS = [
  { id: 'facebook', name: 'Facebook', color: '#1877F2', icon: '📘' },
  { id: 'instagram', name: 'Instagram', color: '#E4405F', icon: '📷' },
  { id: 'x', name: 'X (Twitter)', color: '#000000', icon: '🐦' },
  { id: 'linkedin', name: 'LinkedIn', color: '#0A66C2', icon: '💼' },
  { id: 'tiktok', name: 'TikTok', color: '#000000', icon: '🎵' },
  { id: 'pinterest', name: 'Pinterest', color: '#BD081C', icon: '📌' },
  { id: 'snapchat', name: 'Snapchat', color: '#FFFC00', icon: '👻' },
  { id: 'youtube', name: 'YouTube', color: '#FF0000', icon: '📺' },
];