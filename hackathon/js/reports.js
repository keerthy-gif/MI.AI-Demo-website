/* ========================================================
   AUDIT REPORT COMPILATION MATRIX (PDF & PRINT LAYOUTS)
   ======================================================== */

import { formatCurrency } from './utils.js';

export class ReportsModule {
    constructor() {}

    compileReport(expensesList, revenue, industryName) {
        const reportContainer = document.getElementById("reports-preview-box");
        if (!reportContainer) return;

        const checkRevenue = document.getElementById("report-opt-revenue")?.checked ?? true;
        const checkExpenses = document.getElementById("report-opt-expenses")?.checked ?? true;
        const checkAI = document.getElementById("report-opt-ai")?.checked ?? true;

        const totalExpenses = expensesList.reduce((acc, c) => acc + c.amount, 0);
        const profit = revenue - totalExpenses;

        let html = `
            <div class="print-full bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-6">
                <!-- Report Header -->
                <div class="flex justify-between items-start border-b border-slate-800 pb-4">
                    <div>
                        <h1 class="text-lg font-black text-white">MarketIntel.AI — Strategic Review Audit</h1>
                        <p class="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Industry Context: ${industryName}</p>
                    </div>
                    <div class="text-right">
                        <span class="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">CONFIDENTIAL</span>
                        <p class="text-[10px] text-slate-500 mt-2">Generated: ${new Date().toLocaleDateString()}</p>
                    </div>
                </div>
        `;

        // 1. Revenue Summaries
        if (checkRevenue) {
            html += `
                <div class="space-y-2">
                    <h3 class="text-xs font-bold text-slate-200 uppercase tracking-wider border-l-2 border-indigo-500 pl-2">1. Operating Income Matrix</h3>
                    <div class="grid grid-cols-3 gap-4 text-xs bg-slate-950 p-3 rounded-xl border border-slate-800">
                        <div>
                            <span class="text-slate-500 text-[10px] block">Gross Revenue</span>
                            <span class="font-bold text-slate-300">${formatCurrency(revenue)}</span>
                        </div>
                        <div>
                            <span class="text-slate-500 text-[10px] block">Operating Expenses</span>
                            <span class="font-bold text-pink-400">${formatCurrency(totalExpenses)}</span>
                        </div>
                        <div>
                            <span class="text-slate-500 text-[10px] block">Net Income Margins</span>
                            <span class="font-bold text-emerald-400">${formatCurrency(profit)}</span>
                        </div>
                    </div>
                </div>
            `;
        }

        // 2. Expenses Table Compilation
        if (checkExpenses) {
            html += `
                <div class="space-y-2">
                    <h3 class="text-xs font-bold text-slate-200 uppercase tracking-wider border-l-2 border-indigo-500 pl-2">2. Operating Expenses Ledger</h3>
                    <div class="overflow-x-auto bg-slate-950 rounded-xl border border-slate-800">
                        <table class="w-full text-left text-[11px] text-slate-300">
                            <thead class="bg-slate-900 border-b border-slate-800 font-bold uppercase text-slate-400">
                                <tr>
                                    <th class="p-3">Merchant / Line Item</th>
                                    <th class="p-3">Category Classification</th>
                                    <th class="p-3">Date</th>
                                    <th class="p-3 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-slate-900">
                                ${expensesList.map(e => `
                                    <tr>
                                        <td class="p-3 font-bold text-slate-200">${e.title}</td>
                                        <td class="p-3 font-mono">${e.category}</td>
                                        <td class="p-3">${e.date}</td>
                                        <td class="p-3 text-right font-bold text-pink-400">${formatCurrency(e.amount)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        // 3. AI Core Diagnostics
        if (checkAI) {
            // Basic alerts & loss predictions summaries
            const expRatio = (totalExpenses / (revenue || 1)) * 100;
            html += `
                <div class="space-y-2">
                    <h3 class="text-xs font-bold text-slate-200 uppercase tracking-wider border-l-2 border-indigo-500 pl-2">3. Autonomous Intelligence Core Diagnostics</h3>
                    <div class="bg-slate-950 p-4 rounded-xl border border-slate-800 text-[11px] space-y-2 leading-relaxed text-slate-400">
                        <p><span class="text-indigo-400 font-bold">Overhead Assessment:</span> Cumulative operating expenses account for <span class="text-pink-400 font-bold">${expRatio.toFixed(1)}%</span> of overall baseline revenues. System calculations suggest immediate deployments of the recommender engine options.</p>
                        <p><span class="text-indigo-400 font-bold">Predictive Risk Level:</span> ${totalExpenses > revenue * 0.5 ? '<span class="text-rose-400 font-black">HIGH RISK VARIANCE</span>' : '<span class="text-emerald-400 font-black">OPTIMAL RANGE</span>'}</p>
                    </div>
                </div>
            `;
        }

        html += `
                <div class="text-[9px] text-slate-500 text-center pt-6 border-t border-slate-900">
                    Compiled automatically via MarketIntel.AI Decision Intelligence Core. Authorized personnel use only.
                </div>
            </div>
        `;

        reportContainer.innerHTML = html;
    }
}
