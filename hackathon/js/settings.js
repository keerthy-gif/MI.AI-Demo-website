/* ========================================================
   SYSTEM VARIABLE CONTROL MATRIX (SETTINGS & TELEMETRY)
   ======================================================== */

export class SettingsModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
    }

    loadSettingsData() {
        const settings = this.storage.getSettings();

        const currencySel = document.getElementById("settings-currency");
        const waDigest = document.getElementById("settings-whatsapp");
        const obEmails = document.getElementById("settings-overbudget");
        const geminiKeyInput = document.getElementById("settings-gemini-key");
        
        // Supabase Settings elements
        const subUrl = document.getElementById("settings-supabase-url");
        const subKey = document.getElementById("settings-supabase-key");

        if (currencySel) currencySel.value = settings.currency;
        if (waDigest) waDigest.checked = settings.whatsappDigest;
        if (obEmails) obEmails.checked = settings.overBudgetEmails;
        if (geminiKeyInput) geminiKeyInput.value = settings.geminiApiKey || '';

        if (subUrl) subUrl.value = localStorage.getItem('supabase_url') || '';
        if (subKey) subKey.value = localStorage.getItem('supabase_key') || '';
    }

    saveSettingsData(onSettingsChangedCallback) {
        const currentSettings = this.storage.getSettings();

        const updated = {
            ...currentSettings,
            currency: document.getElementById("settings-currency")?.value || currentSettings.currency,
            whatsappDigest: document.getElementById("settings-whatsapp")?.checked ?? currentSettings.whatsappDigest,
            overBudgetEmails: document.getElementById("settings-overbudget")?.checked ?? currentSettings.overBudgetEmails,
            geminiApiKey: document.getElementById("settings-gemini-key")?.value || ''
        };

        this.storage.saveSettings(updated);

        // Supabase update checks
        const dbUrl = document.getElementById("settings-supabase-url")?.value.trim() || '';
        const dbKey = document.getElementById("settings-supabase-key")?.value.trim() || '';

        if (dbUrl && dbKey) {
            const enabled = this.storage.updateCredentials(dbUrl, dbKey);
            if (enabled) {
                alert("Database Integration: Cloud database sync connected successfully.");
            } else {
                alert("Database Connection Warning: Failed to connect. Check configuration variables.");
            }
        } else {
            this.storage.clearCredentials();
        }

        if (onSettingsChangedCallback) onSettingsChangedCallback();
    }

    // Backup & Restore Utilities
    backupSystem() {
        try {
            const backup = {
                profile: this.storage.getProfile(),
                settings: this.storage.getSettings(),
                sim_users: localStorage.getItem('sim_registered_users') || '[]',
                timestamp: Date.now()
            };

            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup));
            const dlAnchor = document.createElement('a');
            dlAnchor.setAttribute("href", dataStr);
            dlAnchor.setAttribute("download", `MarketIntel_System_Backup_${Date.now()}.json`);
            document.body.appendChild(dlAnchor);
            dlAnchor.click();
            document.body.removeChild(dlAnchor);
            alert("Backup completed successfully. Saved local backup file.");
        } catch (e) {
            alert("Backup failure: " + e.message);
        }
    }

    restoreSystem(fileEvent, onFinishedCallback) {
        const file = fileEvent.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                if (data.profile && data.settings) {
                    this.storage.saveProfile(data.profile);
                    this.storage.saveSettings(data.settings);
                    if (data.sim_users) {
                        localStorage.setItem('sim_registered_users', data.sim_users);
                    }
                    alert("System recovery successful. Restored dashboard profile and variable matrices.");
                    if (onFinishedCallback) onFinishedCallback();
                } else {
                    alert("Validation Error: Invalid recovery file layout.");
                }
            } catch (err) {
                alert("Recovery parsing failure: " + err.message);
            }
        };
        reader.readAsText(file);
    }
}
