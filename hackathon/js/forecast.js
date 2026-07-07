/* ========================================================
   PREDICTIVE ANALYTICS & DECISION INTELLIGENCE ENGINES
   ======================================================== */

import { formatCurrency } from './utils.js';

export class ForecastModule {
    constructor() {}

    // Renders Cash Flow run-rate projections
    renderProjections(expensesList, revenue, timeframe) {
        const wrap = document.getElementById("predictive-forecast-panel");
        if (!wrap) return;

        wrap.innerHTML = "";

        const totalExp = expensesList.reduce((acc, c) => acc + c.amount, 0);

        // Standard coefficients depending on active timeframe
        let tfScale = 1.0;
        if (timeframe === 'today') tfScale = 0.033;
        else if (timeframe === 'weekly') tfScale = 0.23;
        else if (timeframe === 'yearly') tfScale = 12.0;

        const scaledExp = totalExp * tfScale;
        const scaledRev = revenue * tfScale;

        const projections = [
            { label: "Tomorrow's Projected Flow", exp: scaledExp * 0.03, revenue: scaledRev * 0.035, confidence: "98%" },
            { label: "Weekly Run-Rate Window", exp: scaledExp * 0.23, revenue: scaledRev * 0.25, confidence: "94%" },
            { label: "Next Month Roll Forward", exp: scaledExp * 1.05, revenue: scaledRev * 1.10, confidence: "89%" }
        ];

        projections.forEach(p => {
            wrap.innerHTML += `
                <div class="bg-slate-950 border border-slate-800/80 p-5 rounded-2xl shadow-md space-y-3 hover:border-indigo-500/30 transition-all duration-300">
                    <div class="flex justify-between items-center">
                        <span class="text-xs font-bold text-slate-200">${p.label}</span>
                        <span class="text-[9px] font-mono bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded">${p.confidence} Conf.</span>
                    </div>
                    <div class="grid grid-cols-2 gap-3 pt-1 text-xs">
                        <div>
                            <span class="text-[10px] text-slate-500 block font-semibold mb-0.5">Est. Expenses</span>
                            <span class="font-black text-pink-400 text-sm">${formatCurrency(p.exp)}</span>
                        </div>
                        <div>
                            <span class="text-[10px] text-slate-500 block font-semibold mb-0.5">Est. Revenue</span>
                            <span class="font-black text-emerald-400 text-sm">${formatCurrency(p.revenue)}</span>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    // Calculates Business Score based on cash flows, margins, and goals
    calculateHealthScore(revenue, expenses, goalsObj) {
        let score = 75;

        // Ratio analysis
        const expenseRatio = expenses / (revenue || 1);

        if (expenseRatio < 0.4) score += 15;
        else if (expenseRatio > 0.8) score -= 30;
        else if (expenseRatio > 0.5) score -= 10;

        // Target checking
        if (revenue >= goalsObj.revenueGoal) score += 10;
        if (expenses <= goalsObj.expenseBudget) score += 5;
        
        // Limits
        return Math.max(10, Math.min(100, score));
    }

    // Anomaly Detection Algorithm
    runAnomalyDetection(expensesList, revenue, activeIndustry) {
        const anomalies = [];
        const thresholdLimit = revenue * 0.15; // 15% Single Item Threshold limit

        expensesList.forEach(item => {
            if (item.amount > thresholdLimit) {
                anomalies.push({
                    id: item.id,
                    type: 'High Spend Node',
                    title: `Unusual Resource Burst: ${item.category}`,
                    desc: `Allocation for "${item.title}" represents a high concentration vector at ${formatCurrency(item.amount)}.`,
                    tag: 'Concentration Alert',
                    risk: 'Medium'
                });
            }
        });

        // Overhead check
        const totalExp = expensesList.reduce((acc, c) => acc + c.amount, 0);
        if (totalExp > revenue * 0.5) {
            anomalies.push({
                id: 'ov-1',
                type: 'Critical Overhead',
                title: "Critical Overhead Scaling Inflection",
                desc: `Total operating expenses are at ${(totalExp/revenue*100).toFixed(0)}% of absolute revenue. Operating margins are highly compressed.`,
                tag: "High Risk Factor",
                risk: 'High'
            });
        }

        return anomalies;
    }

    // Dynamic Advisor Directives Recommendations
    generateRecommendations(expensesList, revenue) {
        const totalExp = expensesList.reduce((acc, c) => acc + c.amount, 0);
        const ratio = totalExp / (revenue || 1);

        const recs = [
            { action: "Optimize procurement sourcing timelines to reduce localized logistics costs by ~8%.", impact: "Estimated +₹14,500 Monthly Impact", type: "High Confidence" },
            { action: "Consolidate utility contracts or non-essential server instances outside core operational hours.", impact: "Estimated +5% Margin Protection", type: "Medium Confidence" }
        ];

        if (ratio > 0.4) {
            recs.unshift({
                action: "Renegotiate current supplier contract parameters or search bulk pricing alternatives.",
                impact: "Immediate Overhead Reduction Potential",
                type: "Critical Priority"
            });
        }

        return recs;
    }
}
