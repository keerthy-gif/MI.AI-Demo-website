/* ========================================================
   UNIFIED STORAGE & REALTIME SYNC ENGINE (SUPABASE + LOCALSTORAGE)
   ======================================================== */

export class StorageEngine {
    constructor() {
        this.supabaseUrl = localStorage.getItem('supabase_url') || '';
        this.supabaseKey = localStorage.getItem('supabase_key') || '';
        this.supabase = null;
        this.initSupabaseClient();
    }

    initSupabaseClient() {
        if (this.supabaseUrl && this.supabaseKey && window.supabase) {
            try {
                this.supabase = window.supabase.createClient(this.supabaseUrl, this.supabaseKey);
                console.log("Supabase Client initialized successfully.");
            } catch (e) {
                console.error("Failed to initialize Supabase:", e);
                this.supabase = null;
            }
        }
    }

    isSupabaseEnabled() {
        return this.supabase !== null;
    }

    // Config Update
    updateCredentials(url, key) {
        localStorage.setItem('supabase_url', url);
        localStorage.setItem('supabase_key', key);
        this.supabaseUrl = url;
        this.supabaseKey = key;
        this.initSupabaseClient();
        return this.isSupabaseEnabled();
    }

    clearCredentials() {
        localStorage.removeItem('supabase_url');
        localStorage.removeItem('supabase_key');
        this.supabaseUrl = '';
        this.supabaseKey = '';
        this.supabase = null;
    }

    /* --- EXPENSES LEDGER STORAGE API --- */
    async getExpenses(industryKey) {
        if (this.isSupabaseEnabled()) {
            const { data, error } = await this.supabase
                .from('expenses')
                .select('*')
                .eq('industry', industryKey)
                .order('date', { ascending: false });
            if (!error && data) return data;
        }
        
        // Local fallback
        const key = `expenses_${industryKey}`;
        let localData = localStorage.getItem(key);
        if (!localData) {
            // Seed default data if empty
            const defaultSeed = this.getDefaultSeeds(industryKey);
            localStorage.setItem(key, JSON.stringify(defaultSeed));
            return defaultSeed;
        }
        return JSON.parse(localData);
    }

    async saveExpenses(industryKey, expensesList) {
        if (this.isSupabaseEnabled()) {
            // Simple upsert strategy in Supabase
            const { error } = await this.supabase
                .from('expenses')
                .upsert(expensesList.map(e => ({ ...e, industry: industryKey })));
            if (!error) return true;
        }
        
        // Local save
        localStorage.setItem(`expenses_${industryKey}`, JSON.stringify(expensesList));
        return true;
    }

    /* --- PROFILE STORAGE API --- */
    getProfile() {
        const defaultProfile = {
            bizName: "Gourmet Bistro",
            ownerName: "Sarah Jenkins",
            email: "sarah@gourmetbistro.ai",
            phone: "+1 (555) 839-2019",
            role: "Owner",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"
        };
        let profile = localStorage.getItem('profile');
        if (!profile) {
            localStorage.setItem('profile', JSON.stringify(defaultProfile));
            return defaultProfile;
        }
        return JSON.parse(profile);
    }

    saveProfile(profileData) {
        localStorage.setItem('profile', JSON.stringify(profileData));
        // Dispatches global profile update event
        window.dispatchEvent(new CustomEvent('profileUpdated', { detail: profileData }));
    }

    /* --- SYSTEM SETTINGS API --- */
    getSettings() {
        const defaultSettings = {
            currency: "INR",
            whatsappDigest: true,
            overBudgetEmails: true,
            theme: "dark",
            geminiApiKey: localStorage.getItem('gemini_api_key') || ''
        };
        let settings = localStorage.getItem('settings');
        if (!settings) {
            localStorage.setItem('settings', JSON.stringify(defaultSettings));
            return defaultSettings;
        }
        return JSON.parse(settings);
    }

    saveSettings(settingsData) {
        localStorage.setItem('settings', JSON.stringify(settingsData));
        if (settingsData.geminiApiKey) {
            localStorage.setItem('gemini_api_key', settingsData.geminiApiKey);
        } else {
            localStorage.removeItem('gemini_api_key');
        }
    }

    /* --- CHAT HISTORY STORAGE API --- */
    getChatHistory() {
        let history = localStorage.getItem('chat_history');
        if (!history) {
            const welcome = [
                { sender: 'AI', content: "Greetings! I am connected natively to your financial datastream. Ask me to find optimization metrics or forecast profit margins instantly!", timestamp: new Date().toLocaleTimeString() }
            ];
            localStorage.setItem('chat_history', JSON.stringify(welcome));
            return welcome;
        }
        return JSON.parse(history);
    }

    saveChatHistory(historyList) {
        localStorage.setItem('chat_history', JSON.stringify(historyList));
    }

    /* --- DYNAMIC GOALS TRACKER API --- */
    getGoals(industryKey) {
        const key = `goals_${industryKey}`;
        let goals = localStorage.getItem(key);
        if (!goals) {
            const defaultGoals = {
                revenueGoal: 600000,
                expenseBudget: 250000
            };
            localStorage.setItem(key, JSON.stringify(defaultGoals));
            return defaultGoals;
        }
        return JSON.parse(goals);
    }

    saveGoals(industryKey, goalsObj) {
        localStorage.setItem(`goals_${industryKey}`, JSON.stringify(goalsObj));
    }

    /* --- SEED DATA ENGINE FOR MOCK TESTING --- */
    getDefaultSeeds(industryKey) {
        const seeds = {
            restaurant: [
                { id: "exp-1", title: "Fresh Veggie Logistics Delivery", category: "Vegetables", amount: 48000, date: "2026-07-02" },
                { id: "exp-2", title: "High-Tier Prime Meat Processing", category: "Meat", amount: 62000, date: "2026-07-04" },
                { id: "exp-3", title: "Commercial HVAC Central Utility Grid", category: "Electricity", amount: 39000, date: "2026-07-01" },
                { id: "exp-4", title: "Core Staff Executive Allocation", category: "Staff Salary", amount: 120000, date: "2026-06-28" },
                { id: "exp-5", title: "Hyper-Local Target Ad Pushes", category: "Marketing", amount: 45000, date: "2026-07-03" },
                { id: "exp-6", title: "Urban Real Estate HQ Leasing", category: "Rent", amount: 80000, date: "2026-06-15" }
            ],
            retail: [
                { id: "exp-r1", title: "Stock Replenishment Bulk Goods", category: "Stock Purchase", amount: 180000, date: "2026-07-03" },
                { id: "exp-r2", title: "Main Street Branch Rental", category: "Rent", amount: 95000, date: "2026-07-01" },
                { id: "exp-r3", title: "Regional Logistics Freight", category: "Transport", amount: 42000, date: "2026-07-04" },
                { id: "exp-r4", title: "Showroom Clerks Allocation", category: "Salary", amount: 110000, date: "2026-06-30" }
            ],
            manufacturing: [
                { id: "exp-m1", title: "Steel Scrap Sourcing Shipment", category: "Raw Materials", amount: 450000, date: "2026-07-01" },
                { id: "exp-m2", title: "Assembly Hydraulic Maintenance", category: "Machinery Maintenance", amount: 85000, date: "2026-07-03" },
                { id: "exp-m3", title: "Factory Grid Electrical Supply", category: "Factory Electricity", amount: 210000, date: "2026-07-02" },
                { id: "exp-m4", title: "Plant Shift Operators Remuneration", category: "Labor", amount: 320000, date: "2026-06-28" }
            ],
            realestate: [
                { id: "exp-re1", title: "Commercial Office SEO & Adwords Campaign", category: "Property Marketing", amount: 72000, date: "2026-07-04" },
                { id: "exp-re2", title: "Retainer Fees Title Deeds Processing", category: "Legal Fees", amount: 45000, date: "2026-07-02" },
                { id: "exp-re3", title: "Corporate Suite Leasings", category: "Office Rent", amount: 90000, date: "2026-06-15" },
                { id: "exp-re4", title: "Field Operations Fleet Allowance", category: "Travel", amount: 28000, date: "2026-07-03" }
            ],
            marketing: [
                { id: "exp-ma1", title: "Google Display Partner Networks Ads", category: "Advertisement Cost", amount: 140000, date: "2026-07-03" },
                { id: "exp-ma2", title: "Creative Suite Teams Salary", category: "Employee Salary", amount: 220000, date: "2026-06-30" },
                { id: "exp-ma3", title: "Cloud Workspace Hub Platforms", category: "Software Subscription", amount: 38000, date: "2026-07-01" }
            ],
            clothing: [
                { id: "exp-c1", title: "Seasonal Silk Apparel Batches", category: "Inventory Purchase", amount: 98000, date: "2026-07-03" },
                { id: "exp-c2", title: "Flagship Boutique Overhead Leasing", category: "Rent", amount: 65000, date: "2026-07-01" },
                { id: "exp-c3", title: "Sales Representatives Commission Matrix", category: "Salary", amount: 78000, date: "2026-06-28" }
            ],
            jobs: [
                { id: "exp-j1", title: "AWS Compute Cluster Node Scaling", category: "Server Cost", amount: 55000, date: "2026-07-02" },
                { id: "exp-j2", title: "LinkedIn Recruiter Premium Licensing", category: "Cloud Storage", amount: 24000, date: "2026-07-01" },
                { id: "exp-j3", title: "Headhunters Performance Compensation", category: "Recruitment Team Salary", amount: 160000, date: "2026-06-30" }
            ]
        };
        return seeds[industryKey] || seeds.restaurant;
    }
}
