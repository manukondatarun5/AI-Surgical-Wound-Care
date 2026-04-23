const API_URL = import.meta.env.VITE_API_HOST || 'http://180.235.121.253:8108';
// If the URL already contains http/https, use it directly. Otherwise, assume localhost and add protocol.
const BASE_URL = API_URL.startsWith('http') ? API_URL : `http://${API_URL}`;
const API_BASE_URL = `${BASE_URL}/api`;

console.log('[API] Backend URL:', API_BASE_URL);

// Helper for fetch with timeout
async function fetchWithTimeout(resource: string, options: any = {}) {
  const { timeout = 30000 } = options;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(resource, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

export class BackendAPIService {
  private getUserId(): number {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        return user.id || 1;
      }
    } catch (e) {
      // ignore
    }
    return 1;
  }
  private getToken(): string | null {
    return localStorage.getItem('session_token');
  }

  async uploadImage(file: File, caseId?: string): Promise<any> {
    const formData = new FormData();
    formData.append('image', file);
    formData.append('user_id', this.getUserId().toString());
    if (caseId) {
      formData.append('case_id', caseId);
    }
    
    const token = this.getToken();
    const url = token ? `${API_BASE_URL}/upload?session_token=${token}` : `${API_BASE_URL}/upload`;

    try {
      const response = await fetchWithTimeout(url, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Upload failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  }

  async classifyWound(woundId: number, similarLabel?: string, clinicalData?: any): Promise<any> {
    try {
      const token = this.getToken();
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetchWithTimeout(`${API_BASE_URL}/classify`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          wound_id: woundId,
          similar_label: similarLabel,
          clinical_data: clinicalData,
          session_token: token
        })
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Classification failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Classification error:', error);
      throw error;
    }
  }

  async getRecommendations(classificationId: number, woundType: string, confidence: number, symptoms?: any): Promise<any> {
    try {
      const token = this.getToken();
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const body: any = { 
        classification_id: classificationId, 
        wound_type: woundType, 
        confidence,
        session_token: token 
      };
      if (symptoms) {
        Object.assign(body, symptoms);
      }
      const response = await fetchWithTimeout(`${API_BASE_URL}/recommend`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify(body)
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Recommendation failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Recommendation error:', error);
      throw error;
    }
  }

  async getHistory(userId?: number, caseId?: string): Promise<any> {
    try {
      const activeUserId = userId || this.getUserId();
      const token = this.getToken();
      let url = `${API_BASE_URL}/history?user_id=${activeUserId}`;
      if (caseId) url += `&case_id=${caseId}`;
      if (token) url += `&session_token=${token}`;

      const response = await fetchWithTimeout(url, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error(`History fetch failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('History error:', error);
      throw error;
    }
  }

  async createCase(name: string, description?: string, userId?: number): Promise<any> {
    try {
      const activeUserId = userId || this.getUserId();
      const token = this.getToken();
      const headers: any = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetchWithTimeout(`${API_BASE_URL}/create_case`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ 
          name, 
          description, 
          user_id: activeUserId,
          session_token: token 
        })
      });
      if (!response.ok) throw new Error(`Create case failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Create case error:', error);
      throw error;
    }
  }

  async getCases(userId?: number): Promise<any> {
    try {
      const activeUserId = userId || this.getUserId();
      const token = this.getToken();
      let url = `${API_BASE_URL}/cases?user_id=${activeUserId}`;
      if (token) url += `&session_token=${token}`;

      const response = await fetchWithTimeout(url, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error(`Get cases failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Get cases error:', error);
      throw error;
    }
  }

  async saveComparison(caseId: string, woundIdBefore: string, woundIdAfter: string, analysis: any): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/save_comparison`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_id: caseId,
          wound_id_before: woundIdBefore,
          wound_id_after: woundIdAfter,
          analysis: analysis
        }),
      });
      if (!response.ok) throw new Error(`Save comparison failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Save comparison error:', error);
      throw error;
    }
  }

  async compareWounds(baseWoundId: string, currentWoundId: string): Promise<any> {
    try {
      const token = this.getToken();
      const response = await fetch(`${API_BASE_URL}/compare`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          base_wound_id: baseWoundId,
          current_wound_id: currentWoundId,
          session_token: token
        }),
      });
      if (!response.ok) throw new Error(`Comparison failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Comparison error:', error);
      throw error;
    }
  }

  async validateImage(imageData: string): Promise<any> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image_data: imageData
        }),
      });
      if (!response.ok) throw new Error(`Validation failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Validation error:', error);
      throw error;
    }
  }

  async saveAnalysis(woundId: string, analysis: any): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/save_analysis`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          wound_id: woundId,
          analysis: analysis
        }),
      });
      if (!response.ok) throw new Error(`Save analysis failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Save analysis error:', error);
      throw error;
    }
  }

  async deleteWound(woundId: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/wounds/${woundId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error(`Delete wound failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Delete wound error:', error);
      throw error;
    }
  }

  async deleteCase(caseId: string): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/cases/${caseId}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error(`Delete case failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Delete case error:', error);
      throw error;
    }
  }

  async confirmWound(woundId: string, analysis?: any): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/wounds/${woundId}/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(analysis || {})
      });
      if (!response.ok) throw new Error(`Confirm wound failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Confirm wound error:', error);
      throw error;
    }
  }

  async updateProfile(data: any): Promise<any> {
    try {
      const token = localStorage.getItem('session_token');
      const response = await fetchWithTimeout(`${API_BASE_URL}/update_profile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          session_token: token
        }),
      });
      if (!response.ok) throw new Error(`Update profile failed: ${response.statusText}`);
      return await response.json();
    } catch (error) {
      console.error('Update profile error:', error);
      throw error;
    }
  }

  async post(endpoint: string, data: any): Promise<any> {
    try {
      const response = await fetchWithTimeout(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `POST ${endpoint} failed: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`POST ${endpoint} error:`, error);
      throw error;
    }
  }

  localizeUrl(url: string | null | undefined): string {
    if (!url) return '';
    const apiHost = (import.meta.env.VITE_API_HOST || 'http://180.235.121.253:8108').replace(/\/+$/, '');

    // If it's already a full URL
    if (url.startsWith('http')) {
      // If it points to localhost or 127.0.0.1 but the app is configured for a real IP, swap it
      const isLocalUrl = url.includes('localhost') || url.includes('127.0.0.1');
      if (isLocalUrl && !apiHost.includes('localhost') && !apiHost.includes('127.0.0.1')) {
        const apiOrigin = new URL(apiHost).origin;
        return url.replace(/https?:\/\/(localhost|127\.0\.0\.1):\d+/, apiOrigin);
      }
      return url;
    }

    // If it's a relative path, expand it using the API host
    const cleanPath = url.replace(/^\/+/, '');
    return `${apiHost}/${cleanPath}`;
  }
}

export const backendAPI = new BackendAPIService();

