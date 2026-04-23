const API_HOST = import.meta.env.VITE_API_HOST || 'http://180.235.121.253:8108';
const BASE_URL = API_HOST.startsWith('http') ? API_HOST : `http://${API_HOST}`;
const API_BASE_URL = `${BASE_URL}/api`;

export interface User {
    id: number;
    name: string;
    email: string;
    email_verified: boolean;
    phone?: string;
    dateOfBirth?: string;
    bloodType?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
    profileImage?: string;
    createdAt: Date;
}

export interface AuthResponse {
    success: boolean;
    user?: User;
    session_token?: string;
    expires_at?: string;
    error?: string;
}

class AuthService {
    private sessionToken: string | null = null;

    constructor() {
        // Load session from localStorage on initialization
        this.sessionToken = localStorage.getItem('session_token');
    }

    async signup(name: string, email: string, password: string, phone: string, age: number, gender: string): Promise<any> {
        try {
            const response = await fetch(`${API_BASE_URL}/signup`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password, phone, age, gender })
            });

            const data = await response.json();

            // New response format: { success, message, email, otp_sent }
            return data;
        } catch (error) {
            console.error('Signup error:', error);
            return { success: false, error: 'Network error during signup' };
        }
    }

    async login(email: string, password: string): Promise<AuthResponse> {
        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success && data.session_token) {
                this.sessionToken = data.session_token;
                localStorage.setItem('session_token', data.session_token);
                // Robust handle: backend might return {user: {...}} or flat {...}
                const userData = data.user || data;
                const mappedUser = this.mapUser(userData);
                localStorage.setItem('user', JSON.stringify(mappedUser));
                return { ...data, user: mappedUser };
            }

            return data;
        } catch (error) {
            console.error('Login error:', error);
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            return { success: false, error: `Login failed: ${errorMessage} (URL: ${API_BASE_URL}/login)` };
        }
    }

    async logout(): Promise<void> {
        if (!this.sessionToken) return;

        try {
            await fetch(`${API_BASE_URL}/logout`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_token: this.sessionToken })
            });
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            this.sessionToken = null;
            localStorage.removeItem('session_token');
            localStorage.removeItem('user');
        }
    }

    async verifySession(): Promise<User | null> {
        if (!this.sessionToken) return null;

        try {
            const response = await fetch(`${API_BASE_URL}/verify_session`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ session_token: this.sessionToken }),
                // Add a timeout to prevent long hangs
                signal: AbortSignal.timeout(5000)
            });

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) {
                    // Explicitly unauthorized, clear session
                    this.sessionToken = null;
                    localStorage.removeItem('session_token');
                    localStorage.removeItem('user');
                    return null;
                }
                // Other server errors (500 etc), fallback to local
                return this.getCurrentUser();
            }

            const data = await response.json();

            if (data.success) {
                this.sessionToken = localStorage.getItem('session_token'); // Ensure local state sync
                // Robust handle: backend might return {user: {...}} or flat {...}
                const userData = data.user || data;
                const mappedUser = this.mapUser(userData);
                localStorage.setItem('user', JSON.stringify(mappedUser));
                return mappedUser;
            } else if (data.success === false) {
                // Explicitly invalid session from backend
                this.sessionToken = null;
                localStorage.removeItem('session_token');
                localStorage.removeItem('user');
                return null;
            }

            return this.getCurrentUser();
        } catch (error) {
            console.error('Session verification error (falling back to local):', error);
            // On network error, trust the local session for now
            return this.getCurrentUser();
        }
    }

    async verifyOTP(email: string, otp_code: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${API_BASE_URL}/verify-otp?email=${encodeURIComponent(email)}&otp_code=${otp_code}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Verify OTP error:', error);
            return { success: false, error: 'Network error during OTP verification' };
        }
    }

    async resendOTP(email: string): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(`${API_BASE_URL}/resend-otp?email=${encodeURIComponent(email)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await response.json();
            return data;
        } catch (error) {
            console.error('Resend OTP error:', error);
            return { success: false, error: 'Network error during OTP resend' };
        }
    }

    getCurrentUser(): User | null {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    isAuthenticated(): boolean {
        return this.sessionToken !== null && localStorage.getItem('user') !== null;
    }

    async updateProfile(data: any): Promise<AuthResponse> {
        try {
            const response = await fetch(`${API_BASE_URL}/update_profile`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...data,
                    session_token: this.sessionToken
                })
            });

            const result = await response.json();

            if (result.success) {
                // Robust handle: backend might return {user: {...}} or flat {...}
                const userData = result.user || result;
                const mappedUser = this.mapUser(userData);
                localStorage.setItem('user', JSON.stringify(mappedUser));
                return { ...result, user: mappedUser };
            }

            return result;
        } catch (error) {
            console.error('Update profile error:', error);
            return { success: false, error: 'Network error during profile update' };
        }
    }

    private mapUser(backendUser: any): User {
        return {
            id: backendUser.id,
            name: backendUser.name,
            email: backendUser.email,
            email_verified: backendUser.email_verified,
            phone: backendUser.phone,
            dateOfBirth: backendUser.date_of_birth,
            bloodType: backendUser.blood_type,
            emergencyContact: backendUser.emergency_contact,
            emergencyPhone: backendUser.emergency_phone,
            profileImage: backendUser.profile_image,
            createdAt: new Date(backendUser.created_at)
        };
    }

    getSessionToken(): string | null {
        return this.sessionToken;
    }
}

export const authService = new AuthService();
