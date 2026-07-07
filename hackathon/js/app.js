/* ========================================================
   MARKETINTEL.AI — ENTERPRISE PLATFORM CENTRAL BOOTSTRAPPER
   ======================================================== */

import { StorageEngine } from './storage.js';
import { AuthModule } from './auth.js';
import { LanguageModule } from './language.js';
import { ChartModule } from './charts.js';
import { ExpensesModule, industryCategories } from './expenses.js';
import { ForecastModule } from './forecast.js';
import { ProfileModule } from './profile.js';
import { SettingsModule } from './settings.js';
import { ReportsModule } from './reports.js';
import { DashboardModule } from './dashboard.js';
import { AIModule } from './ai.js';
import { formatCurrency, validateEmail } from './utils.js';

// Global baseline revenues mapping
const baselineRevenue = {
    restaurant: 520000, retail: 780000, manufacturing: 2450000, realestate: 1890000, marketing: 620000, clothing: 430000, jobs: 890000
};

class Application {
    constructor() {
        this.storage = new StorageEngine();
        this.auth = new AuthModule(this.storage);
        this.language = new LanguageModule();
        this.charts = new ChartModule();
        this.expenses = new ExpensesModule(this.storage);
        this.forecast = new ForecastModule();
        this.profile = new ProfileModule(this.storage);
        this.settings = new SettingsModule(this.storage);
        this.reports = new ReportsModule();
        this.dashboard = new DashboardModule(this.storage);
        this.ai = new AIModule(this.storage);

        this.activeTimeframe = 'monthly';
        this.currentView = 'dashboard';
        this.init();
    }

    async init() {
        this.setupEventBindings();
        this.checkAuthStatus();
        this.language.renderTranslations();
    }

    checkAuthStatus() {
        const overlay = document.getElementById("auth-overlay");
        const appWrapper = document.getElementById("app-wrapper");

        if (this.auth.isAuthenticated()) {
            if (overlay) overlay.classList.add("hidden");
            if (appWrapper) appWrapper.classList.remove("hidden");
            this.bootPlatformWorkspace();
        } else {
            if (overlay) overlay.classList.remove("hidden");
            if (appWrapper) appWrapper.classList.add("hidden");
            this.showLoginForm();
        }
    }

    showLoginForm() {
        document.getElementById("auth-login-section").classList.remove("hidden");
        document.getElementById("auth-register-section").classList.add("hidden");
        document.getElementById("auth-forgot-section").classList.add("hidden");
    }

    async bootPlatformWorkspace() {
        // Apply saved theme preference
        const currentSettings = this.storage.getSettings();
        if (currentSettings.theme === 'light') {
            document.documentElement.classList.add('light');
        } else {
            document.documentElement.classList.remove('light');
        }

        // Apply dynamic translations
        const savedLang = this.storage.getCurrentLang ? this.storage.getCurrentLang() : 'en';
        this.language.changeLanguage(savedLang);
        const langSelector = document.getElementById("lang-selector");
        if (langSelector) langSelector.value = savedLang;

        // Load profile and setup role visibility
        this.profile.loadProfileData();
        this.settings.loadSettingsData();
        this.applyRoleRestrictions();

        // Load active industry selection
        const indSelector = document.getElementById("global-industry-selector");
        const activeInd = indSelector ? indSelector.value : 'restaurant';
        
        await this.expenses.loadExpenses(activeInd);
        this.expenses.populateCategorySelectors();

        this.synchronizeStateEngine();
        this.dashboard.renderActivities();
        this.renderChatHistory();

        // Check onboarding status
        this.triggerOnboardingCheck();
    }

    applyRoleRestrictions() {
        const role = this.auth.getUserRole();
        const roleBadge = document.getElementById("user-role-badge");
        if (roleBadge) {
            roleBadge.innerText = role;
            roleBadge.className = `text-[9px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded border ${
                role === 'Admin' || role === 'Owner' ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400' :
                role === 'Manager' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' :
                'bg-slate-800 border-slate-700 text-slate-400'
            }`;
        }

        // Restrict database/settings config editing for Employees
        const settingsSaveBtn = document.getElementById("settings-save-btn");
        if (settingsSaveBtn) {
            settingsSaveBtn.disabled = !this.auth.canEditSettings();
            if (settingsSaveBtn.disabled) settingsSaveBtn.classList.add("opacity-50", "cursor-not-allowed");
        }
        
        const backupRestoreRow = document.getElementById("backup-restore-row");
        if (backupRestoreRow) {
            if (!this.auth.canEditSettings()) {
                backupRestoreRow.classList.add("hidden");
            } else {
                backupRestoreRow.classList.remove("hidden");
            }
        }
    }

    synchronizeStateEngine() {
        const indSelector = document.getElementById("global-industry-selector");
        const activeInd = indSelector ? indSelector.value : 'restaurant';
        
        const expensesList = this.expenses.getExpensesList();
        let totalExpenses = expensesList.reduce((acc, c) => acc + c.amount, 0);
        let revenue = baselineRevenue[activeInd];

        // Apply Timeframe Scaling
        if (this.activeTimeframe === 'today') {
            revenue = revenue / 30;
            const todayStr = new Date().toISOString().split('T')[0];
            totalExpenses = expensesList.filter(e => e.date === todayStr).reduce((s, c) => s + c.amount, 0);
        } else if (this.activeTimeframe === 'weekly') {
            revenue = (revenue / 30) * 7;
            totalExpenses = totalExpenses * 0.42;
        } else if (this.activeTimeframe === 'yearly') {
            revenue = revenue * 12;
            totalExpenses = totalExpenses * 11.6;
        }

        const profit = revenue - totalExpenses;
        const lossValue = totalExpenses > revenue ? totalExpenses - revenue : 0;
        
        // Goals Check
        const goals = this.storage.getGoals(activeInd);
        const healthScore = this.forecast.calculateHealthScore(revenue, totalExpenses, goals);

        // Update UI
        this.updateHealthGauge(healthScore);
        const customerFlow = Math.round(revenue / 450);
        this.dashboard.renderKPIGrid(revenue, totalExpenses, profit, lossValue, customerFlow, goals);
        this.dashboard.renderGamification(revenue, totalExpenses, goals);

        // Diagnostics
        const anomalies = this.forecast.runAnomalyDetection(expensesList, revenue, activeInd);
        this.renderDiagnostics(anomalies);

        // Recommendations
        const recs = this.forecast.generateRecommendations(expensesList, revenue);
        this.renderRecommendations(recs);

        // Projections
        this.forecast.renderProjections(expensesList, revenue, this.activeTimeframe);

        // Ledger List Table refresh
        this.expenses.renderTable(() => this.synchronizeStateEngine());

        // Report Compile
        const indName = indSelector ? indSelector.options[indSelector.selectedIndex].text : 'Restaurant Hub';
        this.reports.compileReport(expensesList, revenue, indName);

        // Render visual graphs
        const isLight = document.documentElement.classList.contains('light');
        this.charts.buildInteractiveCharts(expensesList, revenue, isLight);

        // Update Hero summary text
        const bizVal = document.getElementById("profile-biz-name")?.value || "Gourmet Bistro";
        const heroTitle = document.getElementById("dashboard-hero-title");
        const heroDesc = document.getElementById("dashboard-hero-summary");
        if (heroTitle) heroTitle.innerText = `Orchestrating ${bizVal} Analytics`;
        if (heroDesc) {
            heroDesc.innerText = `Platform processing indicates total aggregated overhead at ${((totalExpenses / (revenue || 1)) * 100).toFixed(1)}% of absolute revenue. Core margin generation paths track inside optimal safe zones.`;
        }
    }

    updateHealthGauge(score) {
        const valLabel = document.getElementById("gauge-value");
        const circle = document.getElementById("gauge-circle");
        const condLabel = document.getElementById("gauge-label");

        if (valLabel) valLabel.innerText = score;
        if (circle) circle.setAttribute("stroke-dasharray", `${score}, 100`);
        
        if (condLabel) {
            if (score >= 85) {
                condLabel.innerText = "Excellent Standing";
                condLabel.className = "text-sm font-black text-emerald-400 block mt-0.5";
            } else if (score >= 70) {
                condLabel.innerText = "Good Health";
                condLabel.className = "text-sm font-black text-indigo-400 block mt-0.5";
            } else if (score >= 50) {
                condLabel.innerText = "Average Risk";
                condLabel.className = "text-sm font-black text-amber-400 block mt-0.5";
            } else {
                condLabel.innerText = "Critical Degradation";
                condLabel.className = "text-sm font-black text-rose-500 block mt-0.5";
            }
        }
    }

    renderDiagnostics(anomalies) {
        const panel = document.getElementById("loss-detective-output-grid");
        const alertsBox = document.getElementById("dashboard-live-alerts");
        
        if (!panel || !alertsBox) return;

        panel.innerHTML = "";
        alertsBox.innerHTML = "";

        if (anomalies.length === 0) {
            panel.innerHTML = `<div class="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-xs text-slate-500 col-span-2 text-center"><i class="fa-solid fa-circle-check text-emerald-400 mr-2 text-sm"></i>No margin degradation anomalies discovered across current operations data.</div>`;
            const countBadge = document.getElementById("alert-counter-badge");
            if (countBadge) countBadge.style.display = "none";
            return;
        }

        const countBadge = document.getElementById("alert-counter-badge");
        if (countBadge) {
            countBadge.style.display = "block";
            countBadge.innerText = anomalies.length;
        }

        anomalies.forEach(anom => {
            const isCritical = anom.risk === 'High';
            
            // Add to Loss Detective panel
            panel.innerHTML += `
                <div class="bg-slate-950 border border-slate-800/80 p-5 rounded-2xl shadow-lg flex flex-col justify-between space-y-4 hover:border-rose-500/30 transition-all duration-300">
                    <div class="space-y-1.5">
                        <div class="flex justify-between items-center">
                            <span class="text-xs font-black ${isCritical ? 'text-rose-400' : 'text-amber-400'} tracking-tight">${anom.title}</span>
                            <span class="text-[9px] font-mono ${isCritical ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-amber-500/10 border-amber-500/20 text-amber-400'} border px-2 py-0.5 rounded">${anom.tag}</span>
                        </div>
                        <p class="text-[11px] text-slate-400 leading-relaxed">${anom.desc}</p>
                    </div>
                    <div class="text-[9px] text-slate-500 font-mono flex items-center gap-1.5 bg-slate-900/60 p-2 rounded-xl border border-slate-800"><i class="fa-solid fa-code-fork"></i> Rationale: Multi-variable transaction profiling matches systematic leakage trends.</div>
                </div>
            `;

            // Add live alert to Dashboard banner area
            alertsBox.innerHTML += `
                <div class="border rounded-xl p-3 px-4 flex items-center gap-3 text-xs shadow-md ${isCritical ? 'bg-rose-950/20 border-rose-800/50 text-rose-200' : 'bg-slate-900 border-slate-800 text-indigo-300'} animate-fadeIn">
                    <i class="fa-solid ${isCritical ? 'fa-triangle-exclamation text-rose-500' : 'fa-circle-info text-indigo-400'} text-sm"></i>
                    <div><span class="font-bold">AI Alert:</span> ${anom.type} — <span class="text-slate-400">${anom.desc.split('.')[0]}</span></div>
                </div>
            `;
        });
    }

    renderRecommendations(recs) {
        const stack = document.getElementById("profit-advisor-output-stack");
        if (!stack) return;

        stack.innerHTML = "";
        recs.forEach(rec => {
            const isCrit = rec.type === 'Critical Priority';
            stack.innerHTML += `
                <div class="bg-slate-950 border border-slate-800 p-4 rounded-2xl flex justify-between items-center text-xs gap-4 hover:border-indigo-500/30 transition-colors">
                    <div class="flex items-start gap-3">
                        <div class="bg-indigo-500/10 text-indigo-400 p-2.5 rounded-xl border border-indigo-500/20 shrink-0"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
                        <div>
                            <p class="text-slate-200 font-bold leading-normal">${rec.action}</p>
                            <span class="text-[10px] text-emerald-400 font-medium block mt-1"><i class="fa-solid fa-arrow-trend-up mr-1 text-[9px]"></i>${rec.impact}</span>
                        </div>
                    </div>
                    <span class="text-[9px] font-mono ${isCrit ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-slate-900 border-slate-800 text-slate-400'} px-2.5 py-1 rounded-md tracking-wide shrink-0">${rec.type}</span>
                </div>
            `;
        });
    }

    renderChatHistory() {
        const chatVault = document.getElementById("chat-conversation-vault");
        if (!chatVault) return;

        chatVault.innerHTML = "";
        const history = this.ai.getHistory();

        history.forEach(msg => {
            const isAI = msg.sender === 'AI';
            chatVault.innerHTML += `
                <div class="flex items-start gap-2.5 ${isAI ? '' : 'justify-end'} animate-fadeIn">
                    ${isAI ? `<div class="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center font-bold text-[10px] text-indigo-400 shrink-0"><i class="fa-solid fa-brain"></i></div>` : ''}
                    <div class="chat-bubble ${isAI ? 'assistant' : 'user'}">
                        <div class="chat-text-box">${isAI ? this.ai.parseMarkdown(msg.content) : msg.content}</div>
                        ${isAI ? `<button onclick="copyChatBubbleText(this)" class="absolute top-2 right-2 text-slate-600 hover:text-slate-400 text-[10px]" title="Copy response"><i class="fa-solid fa-copy"></i></button>` : ''}
                        <span class="timestamp">${msg.timestamp}</span>
                    </div>
                </div>
            `;
        });
        chatVault.scrollTop = chatVault.scrollHeight;
    }

    async handleChatSubmission() {
        const field = document.getElementById("chat-entry-field");
        if (!field) return;

        const query = field.value.trim();
        if (!query || this.ai.isTyping) return;

        field.value = "";

        // Push User Bubble
        const chatVault = document.getElementById("chat-conversation-vault");
        const ts = new Date().toLocaleTimeString();
        chatVault.innerHTML += `
            <div class="flex items-start gap-2.5 justify-end animate-fadeIn">
                <div class="chat-bubble user">
                    <div>${query}</div>
                    <span class="timestamp">${ts}</span>
                </div>
            </div>
        `;
        chatVault.scrollTop = chatVault.scrollHeight;

        // Push history
        this.ai.chatHistory.push({ sender: 'User', content: query, timestamp: ts });
        this.storage.saveChatHistory(this.ai.chatHistory);

        // Display typing loaders
        const loadingId = "loader-" + Date.now();
        chatVault.innerHTML += `
            <div id="${loadingId}" class="flex items-start gap-2.5">
                <div class="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center font-bold text-[10px] text-indigo-400 shrink-0"><i class="fa-solid fa-brain"></i></div>
                <div class="chat-bubble assistant flex items-center gap-1 py-3 px-4">
                    <span class="dot-indicator"></span>
                    <span class="dot-indicator"></span>
                    <span class="dot-indicator"></span>
                </div>
            </div>
        `;
        chatVault.scrollTop = chatVault.scrollHeight;

        // Get AI analytical response
        const indSelector = document.getElementById("global-industry-selector");
        const activeInd = indSelector ? indSelector.value : 'restaurant';
        const expensesList = this.expenses.getExpensesList();
        const baseRev = baselineRevenue[activeInd];

        const textResponse = await this.ai.generateResponse(query, expensesList, baseRev, activeInd);
        const parsedHtml = this.ai.parseMarkdown(textResponse);

        // Remove Loader
        const loaderBubble = document.getElementById(loadingId);
        if (loaderBubble) loaderBubble.remove();

        // Stream reply
        chatVault.innerHTML += `
            <div class="flex items-start gap-2.5">
                <div class="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center font-bold text-[10px] text-indigo-400 shrink-0"><i class="fa-solid fa-brain"></i></div>
                <div class="chat-bubble assistant">
                    <div id="streaming-${loadingId}"></div>
                    <button onclick="copyChatBubbleText(this)" class="absolute top-2 right-2 text-slate-600 hover:text-slate-400 text-[10px]" title="Copy response"><i class="fa-solid fa-copy"></i></button>
                    <span class="timestamp">${new Date().toLocaleTimeString()}</span>
                </div>
            </div>
        `;

        const targetDiv = document.getElementById(`streaming-${loadingId}`);
        this.ai.streamTextToElement(targetDiv, parsedHtml, () => {
            // Save reply to history
            this.ai.chatHistory.push({ sender: 'AI', content: textResponse, timestamp: new Date().toLocaleTimeString() });
            this.storage.saveChatHistory(this.ai.chatHistory);
            this.dashboard.addActivity("Engaged with Chat Assistant.", "fa-message", "text-indigo-400");
        });
    }

    triggerOnboardingCheck() {
        const onboardingDone = localStorage.getItem("onboarding_complete") === 'true';
        if (!onboardingDone) {
            this.showOnboardingStep(1);
        }
    }

    showOnboardingStep(stepNum) {
        // Remove active step if any
        const existing = document.getElementById("onboarding-guide-tour");
        if (existing) existing.remove();

        const stepDetails = {
            1: {
                title: "Welcome to MarketIntel.AI!",
                text: "We have structured your prototype into an enterprise platform. Let's do a quick tour of your new tools.",
                target: "sidebar-brand",
                btnText: "Next Module",
                nextStep: 2
            },
            2: {
                title: "Executive Intelligence Metrics",
                text: "Analyze real-time revenue parameters, compound expenses, margins, and platform health gauges instantly.",
                target: "view-dashboard",
                btnText: "See AI Insights",
                nextStep: 3
            },
            3: {
                title: "Autonomous Decision Core Assistant",
                text: "Our chatbot is now upgraded like ChatGPT. Ask questions about your business losses and receive structured, streaming markdown reports.",
                target: "chat-conversation-vault",
                btnText: "Manage Ledger",
                nextStep: 4
            },
            4: {
                title: "Audit Ledger with OCR Scans",
                text: "Log transactions, configure categories, upload receipts, and run automated OCR scanner validations.",
                target: "nav-expenses",
                btnText: "Finish Tour",
                nextStep: null
            }
        };

        const details = stepDetails[stepNum];
        if (!details) return;

        const overlay = document.createElement("div");
        overlay.id = "onboarding-guide-tour";
        overlay.className = "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs";
        overlay.innerHTML = `
            <div class="onboarding-card bg-slate-900 border border-indigo-500 w-full max-w-sm p-5 space-y-4 shadow-2xl animate-fadeIn text-xs">
                <div class="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span class="font-black text-indigo-400 uppercase tracking-widest text-[10px]">Guided Onboarding (Step ${stepNum}/4)</span>
                    <button onclick="closeOnboardingTour()" class="text-slate-500 hover:text-slate-300"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <div class="space-y-2">
                    <h4 class="text-sm font-bold text-white">${details.title}</h4>
                    <p class="text-slate-400 leading-relaxed">${details.text}</p>
                </div>
                <div class="pt-2 flex justify-end space-x-2">
                    ${details.nextStep 
                        ? `<button onclick="nextOnboardingTour(${details.nextStep})" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl transition-all">${details.btnText}</button>`
                        : `<button onclick="closeOnboardingTour()" class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl transition-all">Get Started</button>`
                    }
                </div>
            </div>
        `;

        document.body.appendChild(overlay);
    }

    setupEventBindings() {
        // Navigation clicks switcher
        const views = ["dashboard", "expenses", "insights", "advisor", "forecast", "reports", "profile", "settings"];
        views.forEach(v => {
            const btn = document.getElementById(`nav-${v}`);
            if (btn) {
                btn.addEventListener("click", () => {
                    this.currentView = v;
                    views.forEach(viewId => {
                        document.getElementById(`view-${viewId}`).classList.add("hidden");
                        document.getElementById(`nav-${viewId}`).className = "nav-button w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-900 transition-all border-l-4 border-transparent";
                    });

                    document.getElementById(`view-${v}`).classList.remove("hidden");
                    btn.className = "nav-button w-full flex items-center space-x-3 px-4 py-2.5 rounded-xl text-xs font-bold transition-all text-indigo-400 bg-indigo-500/10 border-l-4 border-indigo-500";
                    
                    // Trigger sidebar auto-closing on mobile layout clicks
                    const asideElement = document.querySelector("aside");
                    const overlay = document.querySelector(".sidebar-overlay");
                    if (asideElement && asideElement.classList.contains("mobile-open")) {
                        asideElement.classList.remove("mobile-open");
                        if (overlay) overlay.classList.remove("active");
                    }
                });
            }
        });

        // Hamburger Menu toggle for Mobile
        const menuBtn = document.getElementById("mobile-menu-trigger");
        const asideElement = document.querySelector("aside");
        const overlay = document.querySelector(".sidebar-overlay");
        
        if (menuBtn && asideElement) {
            menuBtn.addEventListener("click", () => {
                asideElement.classList.add("mobile-open");
                if (overlay) overlay.classList.add("active");
            });
        }
        if (overlay) {
            overlay.addEventListener("click", () => {
                asideElement.classList.remove("mobile-open");
                overlay.classList.remove("active");
            });
        }

        // Sidebar expand collapse (Desktop toggle)
        const toggleSidebarBtn = document.getElementById("desktop-sidebar-toggle");
        if (toggleSidebarBtn && asideElement) {
            toggleSidebarBtn.addEventListener("click", () => {
                asideElement.classList.toggle("collapsed");
                // Rotate the icon
                const icon = toggleSidebarBtn.querySelector("i");
                if (icon) {
                    icon.classList.toggle("fa-chevron-left");
                    icon.classList.toggle("fa-chevron-right");
                }
            });
        }

        // Theme Toggle (Light / Dark)
        const themeBtn = document.getElementById("global-theme-toggle");
        if (themeBtn) {
            themeBtn.addEventListener("click", () => {
                const doc = document.documentElement;
                doc.classList.toggle('light');
                const isLight = doc.classList.contains('light');
                
                // Save Preference
                const settings = this.storage.getSettings();
                settings.theme = isLight ? 'light' : 'dark';
                this.storage.saveSettings(settings);

                // Update charts colors
                const expensesList = this.expenses.getExpensesList();
                const activeInd = document.getElementById("global-industry-selector").value;
                this.charts.buildInteractiveCharts(expensesList, baselineRevenue[activeInd], isLight);
                
                // Add log
                this.dashboard.addActivity(`Switched UI to ${isLight ? 'Light' : 'Dark'} theme.`, "fa-sliders", "text-teal-400");
            });
        }

        // Timeframe selector
        const tfSelect = document.getElementById("timeframe-select");
        if (tfSelect) {
            tfSelect.addEventListener("change", (e) => {
                this.activeTimeframe = e.target.value;
                this.synchronizeStateEngine();
            });
        }

        // Global search triggers
        const gSearch = document.getElementById("global-search-input");
        const gDropdown = document.getElementById("search-dropdown");
        if (gSearch && gDropdown) {
            gSearch.addEventListener("input", () => {
                const query = gSearch.value.toLowerCase();
                if (!query) { gDropdown.classList.add("hidden"); return; }
                
                gDropdown.classList.remove("hidden");
                gDropdown.innerHTML = "";
                
                const matches = this.expenses.getExpensesList().filter(e => 
                    e.title.toLowerCase().includes(query) || 
                    e.category.toLowerCase().includes(query)
                );

                if (matches.length === 0) {
                    gDropdown.innerHTML = `<div class="p-2 text-slate-500">No matching platform nodes located.</div>`;
                    return;
                }

                matches.forEach(m => {
                    const rowDiv = document.createElement("div");
                    rowDiv.className = "p-2 hover:bg-slate-900 cursor-pointer border-b border-slate-900 flex justify-between";
                    rowDiv.innerHTML = `<span class="font-bold text-slate-200">${m.title}</span><span class="text-pink-400 font-bold">${formatCurrency(m.amount)}</span>`;
                    rowDiv.addEventListener("click", () => {
                        document.getElementById("nav-expenses").click();
                        gSearch.value = "";
                        gDropdown.classList.add("hidden");
                    });
                    gDropdown.appendChild(rowDiv);
                });
            });
        }

        // Authentications forms bindings
        const loginForm = document.getElementById("form-auth-login");
        if (loginForm) {
            loginForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const email = document.getElementById("login-email").value;
                const pass = document.getElementById("login-password").value;
                const remember = document.getElementById("login-remember").checked;
                
                const res = await this.auth.login(email, pass, remember);
                if (res.success) {
                    this.checkAuthStatus();
                } else {
                    alert(res.error);
                }
            });
        }

        const registerForm = document.getElementById("form-auth-register");
        if (registerForm) {
            registerForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const name = document.getElementById("register-name").value;
                const email = document.getElementById("register-email").value;
                const pass = document.getElementById("register-password").value;
                const role = document.getElementById("register-role").value;
                const biz = document.getElementById("register-biz").value;

                const res = await this.auth.register(name, email, pass, role, biz);
                if (res.success) {
                    alert("Registration Successful! Please log in.");
                    this.showLoginForm();
                } else {
                    alert(res.error);
                }
            });
        }

        const forgotForm = document.getElementById("form-auth-forgot");
        if (forgotForm) {
            forgotForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const email = document.getElementById("forgot-email").value;
                const res = await this.auth.resetPassword(email);
                if (res.success) {
                    alert("Reset Instruction Sent! A link has been dispatched to your email registry.");
                    this.showLoginForm();
                } else {
                    alert(res.error);
                }
            });
        }

        // Form toggle switches
        const switchReg = document.getElementById("auth-switch-to-register");
        if (switchReg) {
            switchReg.addEventListener("click", () => {
                document.getElementById("auth-login-section").classList.add("hidden");
                document.getElementById("auth-register-section").classList.remove("hidden");
            });
        }
        const switchLogin = document.getElementById("auth-switch-to-login");
        if (switchLogin) {
            switchLogin.addEventListener("click", () => {
                this.showLoginForm();
            });
        }
        const switchLoginFromForgot = document.getElementById("auth-forgot-to-login");
        if (switchLoginFromForgot) {
            switchLoginFromForgot.addEventListener("click", () => {
                this.showLoginForm();
            });
        }
        const switchForgot = document.getElementById("auth-switch-to-forgot");
        if (switchForgot) {
            switchForgot.addEventListener("click", () => {
                document.getElementById("auth-login-section").classList.add("hidden");
                document.getElementById("auth-forgot-section").classList.remove("hidden");
            });
        }

        // Settings profile configuration saves
        const bizNameInput = document.getElementById("profile-biz-name");
        const ownerNameInput = document.getElementById("profile-owner-name");
        if (bizNameInput) bizNameInput.addEventListener("input", () => this.profile.saveProfileData());
        if (ownerNameInput) ownerNameInput.addEventListener("input", () => this.profile.saveProfileData());

        // Password change form
        const chgPassForm = document.getElementById("form-change-password");
        if (chgPassForm) {
            chgPassForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const newPass = document.getElementById("profile-new-password").value;
                this.profile.changeCredentials('password', newPass);
                document.getElementById("profile-new-password").value = "";
            });
        }

        // Settings variables Save form
        const settingsForm = document.getElementById("form-settings-matrix");
        if (settingsForm) {
            settingsForm.addEventListener("submit", (e) => {
                e.preventDefault();
                this.settings.saveSettingsData(() => this.synchronizeStateEngine());
            });
        }

        // Ledger OCR Receipt selector
        const ocrInput = document.getElementById("ocr-file-upload");
        if (ocrInput) {
            ocrInput.addEventListener("change", (e) => {
                this.expenses.mockOcrScan(e, () => {
                    ocrInput.value = "";
                    this.dashboard.addActivity("Uploaded receipt scanning run.", "fa-camera", "text-emerald-400");
                });
            });
        }

        // Ledger modal form submit
        const expenseModalForm = document.querySelector("#expense-entry-modal form");
        if (expenseModalForm) {
            expenseModalForm.addEventListener("submit", async (e) => {
                e.preventDefault();
                const id = document.getElementById("form-expense-id").value;
                const title = document.getElementById("form-title").value;
                const category = document.getElementById("form-category").value;
                const amount = document.getElementById("form-amount").value;
                const date = document.getElementById("form-date").value;

                await this.expenses.saveRecord(id, title, category, amount, date, () => this.synchronizeStateEngine());
                
                // Close modal
                document.getElementById("expense-entry-modal").classList.add("hidden");
                this.dashboard.addActivity(id ? "Edited ledger record." : "Added new transaction.", "fa-wallet", "text-indigo-400");
            });
        }

        // Business goals save form
        const goalsForm = document.getElementById("form-goals-matrix");
        if (goalsForm) {
            goalsForm.addEventListener("submit", (e) => {
                e.preventDefault();
                const ind = document.getElementById("global-industry-selector").value;
                const revGoal = Number(document.getElementById("form-goal-revenue").value);
                const expBudget = Number(document.getElementById("form-goal-expense").value);
                
                this.storage.saveGoals(ind, { revenueGoal: revGoal, expenseBudget: expBudget });
                this.synchronizeStateEngine();
                alert("Platform Goals Configuration: Target models updated successfully.");
                this.dashboard.addActivity("Saved target business metrics.", "fa-bullseye", "text-amber-400");
            });
        }

        // Avatar Upload Image
        const avatarInput = document.getElementById("avatar-file-upload");
        if (avatarInput) {
            avatarInput.addEventListener("change", (e) => {
                this.profile.handleAvatarUpload(e);
            });
        }

        // Backup restore binds
        const backupBtn = document.getElementById("btn-backup-system");
        if (backupBtn) {
            backupBtn.addEventListener("click", () => this.settings.backupSystem());
        }
        const restoreInput = document.getElementById("restore-file-upload");
        if (restoreInput) {
            restoreInput.addEventListener("change", (e) => {
                this.settings.restoreSystem(e, () => {
                    this.bootPlatformWorkspace();
                });
            });
        }

        // Chat helper trigger
        const chatSendBtn = document.getElementById("chat-send-trigger");
        if (chatSendBtn) {
            chatSendBtn.addEventListener("click", () => this.handleChatSubmission());
        }
        const chatInput = document.getElementById("chat-entry-field");
        if (chatInput) {
            chatInput.addEventListener("keypress", (e) => {
                if (e.key === 'Enter') {
                    this.handleChatSubmission();
                }
            });
        }

        // Global Industry context change trigger
        const indSelector = document.getElementById("global-industry-selector");
        if (indSelector) {
            indSelector.addEventListener("change", async (e) => {
                const selected = e.target.value;
                
                // Auto change company profile details depending on industry choice
                const bizTypes = { restaurant: "Gourmet Bistro", retail: "Global Retail Mart", manufacturing: "Apex Forge Heavy Industries", realestate: "Sterling Realty Asset", marketing: "Vanguard Marketing Hub", clothing: "Vogue Fabric Apparel", jobs: "TalentLink Deployment" };
                const currentProfile = this.storage.getProfile();
                currentProfile.bizName = bizTypes[selected];
                this.storage.saveProfile(currentProfile);
                this.profile.loadProfileData();

                // Load expenses
                await this.expenses.loadExpenses(selected);
                this.expenses.populateCategorySelectors();

                // Set goals form values
                const goals = this.storage.getGoals(selected);
                const gRevInput = document.getElementById("form-goal-revenue");
                const gExpInput = document.getElementById("form-goal-expense");
                if (gRevInput) gRevInput.value = goals.revenueGoal;
                if (gExpInput) gExpInput.value = goals.expenseBudget;

                this.synchronizeStateEngine();
                
                this.dashboard.addActivity(`Industry context changed to ${selected.toUpperCase()}.`, "fa-building", "text-indigo-400");
            });
        }

        // Global Language trigger
        const langSelector = document.getElementById("lang-selector");
        if (langSelector) {
            langSelector.addEventListener("change", (e) => {
                this.language.changeLanguage(e.target.value);
            });
        }

        // Log out handler
        const logoutBtns = document.querySelectorAll(".btn-logout-trigger");
        logoutBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                this.auth.logout();
                this.checkAuthStatus();
            });
        });

        // Window level globals helpers mappings (to allow onclick direct trigger bindings from modular HTML)
        window.editExpenseRecord = (id) => {
            const item = this.expenses.getExpensesList().find(e => e.id === id);
            if (!item) return;

            document.getElementById("modal-headline").innerText = "Modify Ledger Record Asset";
            document.getElementById("form-expense-id").value = item.id;
            document.getElementById("form-title").value = item.title;
            document.getElementById("form-category").value = item.category;
            document.getElementById("form-amount").value = item.amount;
            document.getElementById("form-date").value = item.date;
            
            document.getElementById("expense-entry-modal").classList.remove("hidden");
        };

        window.deleteExpenseRecord = async (id) => {
            if (confirm("Confirm removal of this transaction entry?")) {
                await this.expenses.deleteRecord(id, () => this.synchronizeStateEngine());
                this.dashboard.addActivity("Purged ledger transaction record.", "fa-trash-can", "text-rose-400");
            }
        };

        window.closeExpenseModal = () => {
            document.getElementById("expense-entry-modal").classList.add("hidden");
        };

        window.openAddExpenseModal = () => {
            document.getElementById("modal-headline").innerText = "Record Line Expense Entry";
            document.getElementById("form-expense-id").value = "";
            document.getElementById("form-title").value = "";
            document.getElementById("form-amount").value = "";
            document.getElementById("form-date").value = new Date().toISOString().split('T')[0];
            document.getElementById("expense-entry-modal").classList.remove("hidden");
        };

        window.exportExpensesData = (format) => {
            this.expenses.exportData(format);
        };

        window.triggerVoiceInput = () => {
            alert("Speech Synthesizer: Listening for dictation analytics query...");
            setTimeout(() => {
                const field = document.getElementById("chat-entry-field");
                if (field) field.value = "Why profit decreased?";
            }, 1000);
        };

        window.copyChatBubbleText = (btn) => {
            const textBlock = btn.parentElement.querySelector(".chat-text-box");
            if (textBlock) {
                navigator.clipboard.writeText(textBlock.innerText);
                btn.innerHTML = '<i class="fa-solid fa-check text-emerald-400"></i>';
                setTimeout(() => {
                    btn.innerHTML = '<i class="fa-solid fa-copy"></i>';
                }, 1000);
            }
        };

        window.clearChatHistory = () => {
            if (confirm("Reset current active analysis conversation?")) {
                this.ai.clearHistory();
                this.renderChatHistory();
            }
        };

        window.sendSuggestedPrompt = (promptText) => {
            const field = document.getElementById("chat-entry-field");
            if (field) {
                field.value = promptText;
                this.handleChatSubmission();
            }
        };

        window.closeOnboardingTour = () => {
            localStorage.setItem("onboarding_complete", 'true');
            const tour = document.getElementById("onboarding-guide-tour");
            if (tour) tour.remove();
        };

        window.nextOnboardingTour = (stepNum) => {
            this.showOnboardingStep(stepNum);
        };
    }
}

// Instantiate on load
document.addEventListener("DOMContentLoaded", () => {
    window.App = new Application();
});
export { Application };
