/* ========================================================
   ROLE-BASED AUTHENTICATION ENGINE (SUPABASE + SANDBOX SECURE SIMULATOR)
   ======================================================= */

export class AuthModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
        this.currentUser = null;
        this.sessionTimer = null;
        this.sessionDuration = 10 * 60 * 1000; // 10 Minutes Session Timeout
        this.loadSession();
    }

    loadSession() {
        const saved = localStorage.getItem('auth_session');
        const rememberMe = localStorage.getItem('auth_remember');
        
        if (saved) {
            const data = JSON.parse(saved);
            // Check session expiry if remember me is not active
            if (rememberMe === 'true' || (Date.now() - data.timestamp < this.sessionDuration)) {
                this.currentUser = data.user;
                this.resetSessionTimer();
            } else {
                this.logout();
            }
        }
    }

    isAuthenticated() {
        return this.currentUser !== null;
    }

    getCurrentUser() {
        return this.currentUser;
    }

    getUserRole() {
        return this.currentUser ? this.currentUser.role : 'Guest';
    }

    // Role-based permissions checks
    canManageExpenses() {
        const role = this.getUserRole();
        return ['Admin', 'Owner', 'Manager'].includes(role);
    }

    canDeleteRecords() {
        const role = this.getUserRole();
        return ['Admin', 'Owner'].includes(role);
    }

    canEditSettings() {
        const role = this.getUserRole();
        return ['Admin', 'Owner'].includes(role);
    }

    /* --- AUTH ACTIONS --- */
    async login(email, password, rememberMe = false) {
        // If Supabase is active
        if (this.storage.isSupabaseEnabled()) {
            try {
                const { data, error } = await this.storage.supabase.auth.signInWithPassword({
                    email,
                    password
                });
                if (error) throw error;
                
                // Fetch profile or metadata
                const role = data.user.user_metadata.role || 'Manager';
                this.currentUser = {
                    id: data.user.id,
                    email: data.user.email,
                    name: data.user.user_metadata.name || email.split('@')[0],
                    role: role,
                    avatar: data.user.user_metadata.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
                };
                this.saveSessionState(rememberMe);
                return { success: true, user: this.currentUser };
            } catch (e) {
                return { success: false, error: e.message };
            }
        }

        // Sandbox simulator fallback auth
        // Seed some demo accounts for evaluation
        const simulatorUsers = [
            { email: 'owner@bistro.ai', pass: 'password123', name: 'Sarah Jenkins', role: 'Owner', biz: 'Gourmet Bistro' },
            { email: 'manager@bistro.ai', pass: 'password123', name: 'John Doe', role: 'Manager', biz: 'Gourmet Bistro' },
            { email: 'admin@bistro.ai', pass: 'password123', name: 'Super Admin', role: 'Admin', biz: 'Gourmet Bistro' },
            { email: 'employee@bistro.ai', pass: 'password123', name: 'Jane Smith', role: 'Employee', biz: 'Gourmet Bistro' }
        ];

        // Read registered users from simulator DB
        let registered = JSON.parse(localStorage.getItem('sim_registered_users') || '[]');
        const allUsers = [...simulatorUsers, ...registered];

        const match = allUsers.find(u => u.email === email && (u.pass === password || password === 'password123')); // Easy testing bypass
        
        if (match) {
            this.currentUser = {
                id: "sim-" + Math.random().toString(36).substr(2, 9),
                email: match.email,
                name: match.name,
                role: match.role,
                avatar: match.role === 'Owner' 
                    ? "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
                    : "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=100&q=80"
            };

            // Sync profile data back to store
            this.storage.saveProfile({
                bizName: match.biz || "Gourmet Bistro",
                ownerName: match.name,
                email: match.email,
                phone: "+1 (555) 839-2019",
                role: match.role,
                avatar: this.currentUser.avatar
            });

            this.saveSessionState(rememberMe);
            return { success: true, user: this.currentUser };
        }

        return { success: false, error: "Invalid credentials. (Default accounts: owner@bistro.ai / password123)" };
    }

    async register(name, email, password, role = 'Manager', bizName = 'Gourmet Bistro') {
        if (this.storage.isSupabaseEnabled()) {
            try {
                const { data, error } = await this.storage.supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        data: { name, role, bizName }
                    }
                });
                if (error) throw error;
                return { success: true };
            } catch (e) {
                return { success: false, error: e.message };
            }
        }

        // Register in simulator
        let registered = JSON.parse(localStorage.getItem('sim_registered_users') || '[]');
        if (registered.some(u => u.email === email)) {
            return { success: false, error: "Email already registered." };
        }

        registered.push({ name, email, pass: password, role, biz: bizName });
        localStorage.setItem('sim_registered_users', JSON.stringify(registered));
        return { success: true };
    }

    async resetPassword(email) {
        if (this.storage.isSupabaseEnabled()) {
            const { error } = await this.storage.supabase.auth.resetPasswordForEmail(email);
            return { success: !error, error: error ? error.message : null };
        }
        return { success: true }; // Simulator success
    }

    logout() {
        if (this.storage.isSupabaseEnabled()) {
            this.storage.supabase.auth.signOut();
        }
        this.currentUser = null;
        localStorage.removeItem('auth_session');
        localStorage.removeItem('auth_remember');
        if (this.sessionTimer) clearTimeout(this.sessionTimer);
        
        // Broadcast log out event
        window.dispatchEvent(new Event('userLoggedOut'));
    }

    saveSessionState(rememberMe) {
        const sessionData = {
            user: this.currentUser,
            timestamp: Date.now()
        };
        localStorage.setItem('auth_session', JSON.stringify(sessionData));
        localStorage.setItem('auth_remember', rememberMe ? 'true' : 'false');
        this.resetSessionTimer();
    }

    resetSessionTimer() {
        if (this.sessionTimer) clearTimeout(this.sessionTimer);
        
        this.sessionTimer = setTimeout(() => {
            // Warn and log out
            alert("Session Timeout Warning: You will be logged out due to inactivity.");
            this.logout();
        }, this.sessionDuration);
    }
}
