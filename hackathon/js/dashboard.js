/* ========================================================
   DASHBOARD VIEW CONTROLLER (KPI CARDS, ACTIVITIES, GOALS)
   ======================================================== */

import { formatCurrency } from './utils.js';

export class DashboardModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
        this.recentActivities = JSON.parse(localStorage.getItem('dashboard_activities')) || [
            { text: "System initialized context profiles.", time: "1 hour ago", icon: "fa-circle-check", color: "text-emerald-400" },
            { text: "Seeded baseline ledger transaction rows.", time: "45 mins ago", icon: "fa-database", color: "text-indigo-400" }
        ];
    }

    addActivity(text, icon = 'fa-circle-info', color = 'text-indigo-400') {
        const item = {
            text,
            time: "Just now",
            icon,
            color
        };
        this.recentActivities.unshift(item);
        if (this.recentActivities.length > 6) {
            this.recentActivities.pop();
        }
        localStorage.setItem('dashboard_activities', JSON.stringify(this.recentActivities));
        this.renderActivities();
    }

    renderActivities() {
        const list = document.getElementById("recent-activity-list");
        if (!list) return;

        list.innerHTML = "";
        this.recentActivities.forEach(act => {
            list.innerHTML += `
                <div class="activity-item pb-4">
                    <div class="flex justify-between items-start text-xs">
                        <div class="flex items-start gap-2">
                            <i class="fa-solid ${act.icon} ${act.color} mt-0.5 w-4"></i>
                            <span class="text-slate-300 font-medium">${act.text}</span>
                        </div>
                        <span class="text-[9px] text-slate-500 font-mono shrink-0">${act.time}</span>
                    </div>
                </div>
            `;
        });
    }

    // Render KPI Cards Grid
    renderKPIGrid(rev, exp, profit, loss, customerFlow, targetGoals) {
        const grid = document.getElementById("kpi-matrix-grid");
        if (!grid) return;

        grid.innerHTML = "";

        const netIncome = profit - (loss * 0.15); // Custom Net calculation

        const kpis = [
            { title: "Gross Platform Revenue", val: rev, color: "text-emerald-400", icon: "fa-indian-rupee-sign" },
            { title: "Total Operating Expenses", val: exp, color: "text-pink-400", icon: "fa-wallet" },
            { title: "Calculated Net Profit", val: profit, color: "text-indigo-400", icon: "fa-chart-pie" },
            { title: "Direct Margin Loss Leakage", val: loss, color: "text-rose-400", icon: "fa-triangle-exclamation" },
            { title: "Adjusted Net Income", val: netIncome, color: "text-cyan-400", icon: "fa-receipt" },
            { title: "Customer Volumetric Flow", val: customerFlow, color: "text-amber-400", icon: "fa-users" },
            { title: "Marketing Campaign ROI", val: "4.8x Return", color: "text-purple-400", icon: "fa-rectangle-ad", isText: true },
            { title: "Inventory Reserve Depth", val: "92% Logged", color: "text-teal-400", icon: "fa-warehouse", isText: true }
        ];

        kpis.forEach(k => {
            const displayVal = k.isText ? k.val : formatCurrency(k.val);
            grid.innerHTML += `
                <div class="bg-slate-950 border border-slate-800/80 p-4 rounded-2xl shadow-md relative overflow-hidden group hover:border-indigo-500/50 transition-all duration-300">
                    <div class="flex justify-between items-start mb-2">
                        <span class="text-[10px] font-bold tracking-tight text-slate-500 uppercase truncate">${k.title}</span>
                        <div class="bg-slate-900 w-6 h-6 rounded-lg flex items-center justify-center text-[10px] text-slate-400 border border-slate-800">
                            <i class="fa-solid ${k.icon}"></i>
                        </div>
                    </div>
                    <div class="text-base font-black ${k.color} tracking-tight truncate">${displayVal}</div>
                    <div class="text-[9px] mt-1 text-slate-500 flex items-center"><i class="fa-solid fa-circle-check text-emerald-500 mr-1"></i> Realtime Streams</div>
                </div>
            `;
        });
    }

    // Renders gamification widgets (goals progress, achievements)
    renderGamification(revenue, expenses, goals) {
        const revProgressFill = document.getElementById("rev-goal-progress-fill");
        const revProgressLabel = document.getElementById("rev-goal-progress-label");
        const expProgressFill = document.getElementById("exp-goal-progress-fill");
        const expProgressLabel = document.getElementById("exp-goal-progress-label");

        if (revProgressFill && revProgressLabel) {
            const pct = Math.min(100, Math.round((revenue / goals.revenueGoal) * 100));
            revProgressFill.style.width = `${pct}%`;
            revProgressLabel.innerText = `${pct}% Achieved (Target: ${formatCurrency(goals.revenueGoal)})`;
            
            // Adjust fill colors
            if (pct >= 100) revProgressFill.className = "goal-progress-fill bg-emerald-500";
            else if (pct >= 50) revProgressFill.className = "goal-progress-fill bg-indigo-500";
            else revProgressFill.className = "goal-progress-fill bg-amber-500";
        }

        if (expProgressFill && expProgressLabel) {
            const pct = Math.min(100, Math.round((expenses / goals.expenseBudget) * 100));
            expProgressFill.style.width = `${pct}%`;
            expProgressLabel.innerText = `${pct}% Spent (Limit: ${formatCurrency(goals.expenseBudget)})`;

            if (pct > 90) expProgressFill.className = "goal-progress-fill bg-rose-500";
            else if (pct > 70) expProgressFill.className = "goal-progress-fill bg-amber-500";
            else expProgressFill.className = "goal-progress-fill bg-emerald-500";
        }

        this.renderAchievements(revenue, expenses, goals);
    }

    renderAchievements(revenue, expenses, goals) {
        const badgeBox = document.getElementById("achievements-box");
        if (!badgeBox) return;

        badgeBox.innerHTML = "";

        // Award 1: Revenue Champion
        if (revenue >= goals.revenueGoal) {
            badgeBox.innerHTML += this.createBadgeHtml("Revenue Champion", "Exceeded absolute revenue baseline goals.", "fa-trophy", "text-amber-400");
        }

        // Award 2: Budget Guardian
        if (expenses <= goals.expenseBudget) {
            badgeBox.innerHTML += this.createBadgeHtml("Budget Guardian", "Maintained expenses within targets.", "fa-shield-halved", "text-emerald-400");
        }

        // Award 3: Data Pioneer
        badgeBox.innerHTML += this.createBadgeHtml("System Pioneer", "Platform configuration fully set.", "fa-award", "text-indigo-400");
    }

    createBadgeHtml(title, desc, icon, color) {
        return `
            <div class="achievement-badge p-3 flex items-center gap-3">
                <div class="bg-slate-900 w-8 h-8 rounded-lg flex items-center justify-center border border-slate-800 ${color} shrink-0">
                    <i class="fa-solid ${icon} text-sm"></i>
                </div>
                <div class="truncate">
                    <span class="block text-xs font-bold text-slate-200 truncate">${title}</span>
                    <span class="block text-[9px] text-slate-500 truncate">${desc}</span>
                </div>
            </div>
        `;
    }
}
