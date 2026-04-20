
import axios from 'axios';
import { StudentRecord, ApiResponse, LogEntry } from '../types';

const GAS_URL = import.meta.env.VITE_GAS_URL;
const GAS_PROXY_URL = '/api/gas-proxy';

export const isUsingMockData = !GAS_URL;

interface GoogleTokens {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expiry_date?: number;
}

export interface UserProfile {
  email: string;
  name: string;
  picture?: string;
}

const getStoredTokens = (): GoogleTokens | null => {
  const stored = localStorage.getItem('google_tokens');
  if (!stored) return null;
  try {
    const tokens = JSON.parse(stored);
    if (tokens.expiry_date && tokens.expiry_date < Date.now()) {
      localStorage.removeItem('google_tokens');
      return null;
    }
    return tokens;
  } catch (e) {
    return null;
  }
};

// Mock data for initial development and fallback
const MOCK_STUDENTS: StudentRecord[] = Array.from({ length: 50 }, (_, i) => ({
  lrn: `10100${i + 1}`,
  last_name: ['Santos', 'Dela Cruz', 'Garcia', 'Reyes', 'Pascual'][i % 5],
  first_name: ['Maria', 'Juan', 'Jose', 'Ana', 'Pedro'][i % 5],
  middle_name: ['Bautista', 'Cruz', 'Mendoza', 'Lopez', 'Ramos'][i % 5],
  extension: i % 10 === 0 ? 'Jr.' : '',
  sex: i % 2 === 0 ? 'Female' : 'Male',
  gpa: Math.floor(Math.random() * (100 - 75 + 1) + 75),
  pathway: ['Business and Entrepreneurship', 'Engineering', 'Social Sciences', 'Health Sciences', 'Sports Sciences'][i % 5] as any,
  session: i % 2 === 0 ? 'Morning' : 'Afternoon',
  contact_number: `09${Math.floor(100000000 + Math.random() * 900000000)}`,
  email_address: `student${i + 1}@example.com`
}));

export const studentService = {
  async loginWithGoogle(): Promise<void> {
    const redirectUri = `${window.location.origin}/auth/callback`;
    const response = await axios.get<{ url: string }>('/api/auth/url', {
      params: { redirect_uri: redirectUri }
    });
    
    return new Promise((resolve, reject) => {
      const width = 500;
      const height = 600;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      const popup = window.open(
        response.data.url,
        'google-login',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      
      const handleMessage = (event: MessageEvent) => {
        if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
          localStorage.setItem('google_tokens', JSON.stringify(event.data.tokens));
          if (event.data.profile) {
            localStorage.setItem('user_profile', JSON.stringify(event.data.profile));
          }
          window.removeEventListener('message', handleMessage);
          resolve();
        }
      };
      
      window.addEventListener('message', handleMessage);
      
      const checkPopup = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(checkPopup);
          window.removeEventListener('message', handleMessage);
          reject(new Error('Login cancelled'));
        }
      }, 1000);
    });
  },

  isLoggedIn(): boolean {
    return !!getStoredTokens();
  },

  getCurrentUser(): UserProfile | null {
    const stored = localStorage.getItem('user_profile');
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch (e) {
      return null;
    }
  },

  logout() {
    localStorage.removeItem('google_tokens');
    localStorage.removeItem('user_profile');
  },

  async fetchStudents(): Promise<StudentRecord[]> {
    if (!GAS_URL) {
      console.warn('VITE_GAS_URL not found, using mock data.');
      return new Promise((resolve) => {
        setTimeout(() => resolve(MOCK_STUDENTS), 1000);
      });
    }

    const tokens = getStoredTokens();
    
    try {
      const response = await axios.get<ApiResponse<StudentRecord[]>>(GAS_PROXY_URL, {
        params: { action: 'getData' },
        headers: tokens ? { 
          'Authorization': `Bearer ${tokens.access_token}` 
        } : {}
      });
      if (response.data.status === 'success') {
        const rawData = response.data.data || [];
        if (rawData.length > 0) {
          console.log('[API] Sample student raw data keys:', Object.keys(rawData[0]));
        }
        // Robust mapping to handle variations in GAS property naming (PascalCase vs camelCase)
        return rawData.map((s: any) => ({
          lrn: String(s.lrn || s.LRN || ''),
          last_name: s.last_name || s.LastName || s['Last Name'] || '',
          first_name: s.first_name || s.FirstName || s['First Name'] || '',
          middle_name: s.middle_name || s.MiddleName || s['Middle Name'] || '',
          extension: s.extension || s.Extension || '',
          sex: s.sex || s.Sex || 'Other',
          gpa: parseFloat(String(s.gpa || s.GPA || 0)),
          pathway: s.pathway || s.Pathway || '',
          session: s.session || s.Session || 'Morning',
          contact_number: s.contact_number || s.ContactNumber || s['Contact Number'] || '',
          email_address: s.email_address || s.EmailAddress || s['Email Address'] || '',
        }));
      }
      throw new Error(response.data.message || 'Failed to fetch data');
    } catch (error: any) {
      console.error('API Error:', error);
      throw error;
    }
  },

  async fetchLogs(): Promise<LogEntry[]> {
    if (!GAS_URL) {
      return [];
    }

    console.log('[API] Fetching logs with action: getLogs (using POST)');
    const tokens = getStoredTokens();
    
    try {
      // Switching to POST for fetching logs as it's more reliable across various proxy environments
      const response = await axios.post<ApiResponse<LogEntry[]>>(GAS_PROXY_URL, {
        action: 'getLogs'
      }, {
        headers: tokens ? { 
          'Authorization': `Bearer ${tokens.access_token}` 
        } : {}
      });

      console.log('[API] Logs response status:', response.data.status);
      
      if (response.data.status === 'success') {
        const logs = response.data.data || [];
        // Optional: Ensure keys are lowercase if GAS returned them that way
        return logs.map(log => ({
          timestamp: log.timestamp || (log as any).Timestamp,
          user: log.user || (log as any).User,
          action: log.action || (log as any).Action,
          details: log.details || (log as any).Details
        }));
      }
      throw new Error(response.data.message || 'Failed to fetch logs');
    } catch (error: any) {
      console.error('API Error Fetching Logs:', error);
      // If error message is "Invalid action", it's a dead giveaway that the GAS code is old
      if (error.response?.data?.message === 'Invalid action' || error.message === 'Invalid action') {
        throw new Error('VERSION ERROR: Your Google Script is running an OLD version. Please re-deploy a "New Deployment" in Apps Script.');
      }
      throw error;
    }
  },

  async updateStudent(lrn: string, updatedFields: Partial<StudentRecord>, userEmail?: string): Promise<void> {
    if (!GAS_URL) {
      console.warn('VITE_GAS_URL not found, simulating update.');
      return new Promise((resolve) => {
        setTimeout(() => {
          const index = MOCK_STUDENTS.findIndex(s => s.lrn === lrn);
          if (index !== -1) {
            MOCK_STUDENTS[index] = { ...MOCK_STUDENTS[index], ...updatedFields };
          }
          resolve();
        }, 800);
      });
    }

    const tokens = getStoredTokens();

    try {
      const data = {
        action: 'updateData',
        id: lrn,
        updatedFields,
        userEmail: userEmail || 'Admin User'
      };
      const response = await axios.post<ApiResponse<string>>(GAS_PROXY_URL, data, {
        headers: { 
          'Content-Type': 'application/json',
          ...(tokens ? { 'Authorization': `Bearer ${tokens.access_token}` } : {})
        }
      });
      if (response.data.status === 'success') {
        return;
      }
      throw new Error(response.data.message || 'Failed to update data');
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  async deleteStudent(lrn: string, userEmail?: string): Promise<void> {
    if (!GAS_URL) {
      console.warn('VITE_GAS_URL not found, simulating delete.');
      return new Promise((resolve) => {
        setTimeout(() => {
          const index = MOCK_STUDENTS.findIndex(s => s.lrn === lrn);
          if (index !== -1) {
            MOCK_STUDENTS.splice(index, 1);
          }
          resolve();
        }, 800);
      });
    }

    const tokens = getStoredTokens();

    try {
      const data = {
        action: 'deleteData',
        id: lrn,
        userEmail: userEmail || 'Admin User'
      };
      const response = await axios.post<ApiResponse<string>>(GAS_PROXY_URL, data, {
        headers: { 
          'Content-Type': 'application/json',
          ...(tokens ? { 'Authorization': `Bearer ${tokens.access_token}` } : {})
        }
      });
      if (response.data.status === 'success') {
        return;
      }
      throw new Error(response.data.message || 'Failed to delete data');
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  },

  async logAction(action: string, details: string, userEmail?: string): Promise<void> {
    if (!GAS_URL) {
      console.log(`[Mock Log] Action: ${action}, Details: ${details}, User: ${userEmail}`);
      return;
    }
    const tokens = getStoredTokens();
    try {
      const data = {
        action: 'logAction',
        details: `${action}: ${details}`,
        userEmail: userEmail || 'Admin User'
      };
      await axios.post(GAS_PROXY_URL, data, {
        headers: { 
          'Content-Type': 'application/json',
          ...(tokens ? { 'Authorization': `Bearer ${tokens.access_token}` } : {})
        }
      });
    } catch (error) {
      console.error('Failed to log action:', error);
    }
  }
};
