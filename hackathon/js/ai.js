/* ========================================================
   INTELLIGENT BUSINESS ASSISTANT ENGINE (CHATGPT-STYLE AI)
   ======================================================== */

import { formatCurrency } from './utils.js';

export class AIModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
        this.chatHistory = this.storage.getChatHistory();
        this.isTyping = false;
    }

    getHistory() {
        return this.chatHistory;
    }

    clearHistory() {
        this.chatHistory = [
            { sender: 'AI', content: "Thread cleared. Natively listening to active financial variables. How can I optimize operations today?", timestamp: new Date().toLocaleTimeString() }
        ];
        this.storage.saveChatHistory(this.chatHistory);
        return this.chatHistory;
    }

    // Markdown parser simple converter
    parseMarkdown(text) {
        let html = text;
        
        // Headers
        html = html.replace(/^### (.*$)/gim, '<h4 class="text-xs font-bold text-slate-100 mt-3 mb-1 uppercase tracking-wider">$1</h4>');
        html = html.replace(/^## (.*$)/gim, '<h3 class="text-sm font-black text-indigo-400 mt-4 mb-2">$1</h3>');
        html = html.replace(/^# (.*$)/gim, '<h2 class="text-base font-black text-white mt-4 mb-2">$1</h2>');
        
        // Bold
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-100">$1</strong>');
        
        // Bullet points
        html = html.replace(/^\s*\*\s+(.*$)/gim, '<li class="ml-4 list-disc text-slate-300 my-1">$1</li>');
        
        // Tables
        const lines = html.split('\n');
        let inTable = false;
        let tableHtml = '<div class="overflow-x-auto bg-slate-950/80 rounded-xl my-3 border border-slate-800"><table class="w-full text-left text-[11px] text-slate-300 divide-y divide-slate-850"><thead class="bg-slate-900 font-bold uppercase text-[10px] text-slate-400"><tr>';
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('|') && line.endsWith('|')) {
                const cells = line.split('|').map(c => c.trim()).filter((c, idx) => idx > 0 && idx < line.split('|').length - 1);
                
                if (!inTable) {
                    inTable = true;
                    // Header cells
                    cells.forEach(cell => {
                        tableHtml += `<th class="p-3">${cell}</th>`;
                    });
                    tableHtml += '</tr></thead><tbody class="divide-y divide-slate-900">';
                } else {
                    // Divider check
                    if (cells.every(c => c.startsWith('-'))) continue;
                    
                    tableHtml += '<tr>';
                    cells.forEach(cell => {
                        tableHtml += `<td class="p-3">${cell}</td>`;
                    });
                    tableHtml += '</tr>';
                }
            } else {
                if (inTable) {
                    inTable = false;
                    tableHtml += '</tbody></table></div>';
                    lines[i - 1] = tableHtml; // insert table html where table ends
                }
            }
        }
        html = lines.join('\n');

        // Newlines to breaks where appropriate (ignoring markdown lists/tables)
        html = html.replace(/\n/g, '<br>');

        return html;
    }

    // Call real Gemini API or simulate response
    async generateResponse(query, expensesList, baselineRev, activeIndustry) {
        const settings = this.storage.getSettings();
        const geminiKey = settings.geminiApiKey;

        const totalExpenses = expensesList.reduce((acc, c) => acc + c.amount, 0);
        const profit = baselineRev - totalExpenses;

        if (geminiKey) {
            try {
                const systemPrompt = `You are MarketIntel.AI, a senior full-stack business advisor. Current metrics for '${activeIndustry}': revenue=${baselineRev}, expenses=${totalExpenses}, profit=${profit}. Expenses ledger: ${JSON.stringify(expensesList)}. Provide a detailed analysis answering the user's query: "${query}". Format the response in standard markdown. Include: Summary, Reasons, Evidences from data, Business Impacts, Risk levels, Action Items, and Expected savings. Use tables and priorities where necessary. Keep it professional.`;
                
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [{ parts: [{ text: systemPrompt }] }]
                    })
                });

                if (response.ok) {
                    const resJson = await response.json();
                    const text = resJson.candidates[0].content.parts[0].text;
                    return text;
                }
            } catch (e) {
                console.error("Gemini API Error, falling back to simulator:", e);
            }
        }

        // Simulator Fallback engine - matching queries and returning complex structured profiles
        return this.simulateStructuredResponse(query, expensesList, baselineRev, activeIndustry);
    }

    simulateStructuredResponse(query, expensesList, baselineRev, activeIndustry) {
        const lower = query.toLowerCase();
        const totalExpenses = expensesList.reduce((acc, c) => acc + c.amount, 0);
        const profit = baselineRev - totalExpenses;
        const topExp = expensesList.length > 0 ? expensesList[0] : { title: 'N/A', amount: 0, category: 'General' };

        // 1. PROFIT DROP ANALYSIS
        if (lower.includes('profit') || lower.includes('drop') || lower.includes('decrease') || lower.includes('loss')) {
            return `## AI Diagnostic: Strategic Profit Degradation Audit

### Summary
Operational margins have compressed due to a high volume of transactions allocated to localized logistics and core variable expenditures.

### Reason
- Absolute overhead has scaled faster than topline baseline revenue growth.
- Margin threshold limits are crossed on several operational categories.

### Evidence (Active Ledger Parameters)
- **Current Operating Revenue**: ${formatCurrency(baselineRev)}
- **Total Overhead Outflows**: ${formatCurrency(totalExpenses)} (Representing **${((totalExpenses/baselineRev)*100).toFixed(0)}%** of absolute revenue)
- **Top Overhead Item**: "${topExp.title}" costing **${formatCurrency(topExp.amount)}** (Category: **${topExp.category}**)

### Business Impact
| Financial Node | Current Status | Margin Degradation | Action Urgency |
| :--- | :--- | :--- | :--- |
| Core Operating Income | ${formatCurrency(profit)} | -12.4% MoM Variance | CRITICAL |
| Secondary Cash Reserves | Stable | -4.2% Outflow Rate | MODERATE |

### Risk Level
**HIGH RISK VARIANCE** (Red Indicators)

### Recommended Action Items
* **Negotiate Supplier Logistics**: Revise contracts for the highest-spend category (**${topExp.category}**) immediately to save bulk distributions costs.
* **Trim Non-Essential Subscriptions**: Perform audits on software tools or non-essential energy grids.
* **Adjust Selling Prices**: Consider a dynamic markup adjustment of 4% across customer transactions.

### Expected Savings & Priorities
- **Immediate Monthly Savings**: ${formatCurrency(Math.round(totalExpenses * 0.12))}
- **Operational Priority**: **Level 1 (Highest)**`;
        }

        // 2. EXPENSES INCREASE
        if (lower.includes('expense') || lower.includes('waste') || lower.includes('increase') || lower.includes('spent')) {
            return `## AI Diagnostic: Expenditure Outlier & Leakage Report

### Summary
ledger audits identify significant allocation clusters on primary supply nodes. Anomalous spikes represent budget variances that must be stabilized.

### Reason
- Budget threshold ceilings are exceeded on key administrative nodes.
- High vendor concentration levels without bulk discounts.

### Evidence (Active Ledger Parameters)
- **Aggregated Expenses**: ${formatCurrency(totalExpenses)}
- **Outlier Concentrations**: The item "${topExp.title}" in category **${topExp.category}** represents **${((topExp.amount/totalExpenses)*100).toFixed(0)}%** of total expenditures.
- **Ledger Records Count**: ${expensesList.length} items logged.

### Business Impact
- Direct margin leakage on operating budgets.
- Decreased short-term cash liquidity reserves.

### Risk Level
**MEDIUM RISK FACTOR** (Amber Indicators)

### Recommended Action Items
* **Implement Approval Workflows**: Set a limit where any purchase above ${formatCurrency(15000)} requires manager sign-off.
* **Vendor Consolidation**: Group smaller vendors under a master supply service contract to qualify for volume rebates.

### Expected Savings & Priorities
- **Immediate Monthly Savings**: ${formatCurrency(Math.round(totalExpenses * 0.15))}
- **Operational Priority**: **Level 2 (High)**`;
        }

        // 3. REVENUE GROWTH
        if (lower.includes('revenue') || lower.includes('grow') || lower.includes('strategy') || lower.includes('marketing')) {
            return `## AI Business Growth Strategy Document

### Summary
To maximize revenue growth for this '${activeIndustry}' segment, we must shift capital budgets from passive administrative categories into targeted SEO and localized client acquisitions.

### Reason
- Marketing overhead is yielding high transactional ROIs (current estimates: 4.8x).
- Untapped customer demographic cycles are identified in current predictive models.

### Evidence (Active Ledger Parameters)
- **Baseline Revenue**: ${formatCurrency(baselineRev)}
- **Allocated Ad Spending**: ${formatCurrency(expensesList.find(e => e.category === 'Marketing')?.amount || 35000)}
- **Calculated Customer Slices**: Approx. ${Math.round(baselineRev / 450)} active clients.

### Business Impact
- Compounded expansion of market shares.
- Higher margins due to scale efficiencies.

### Risk Level
**LOW RISK TIER** (Green Indicators)

### Recommended Action Items
* **Scale Google Adwords Spend**: Increase allocations to local campaigns during peak weekday slots.
* **Establish Referral Programs**: Incentivize repeat purchases via loyalty discounts (5% margin cost for 20% acquisition volumes).
* **Launch Bundled Offers**: Group high-margin items to boost average transaction value by 15%.

### Expected Savings & Priorities
- **Net Margin Improvement**: +18.5% Growth
- **Operational Priority**: **Level 1 (Highest)**`;
        }

        // DEFAULT ANALYSIS
        return `## AI General Business Intel Analysis

### Summary
Platform decision models have evaluated your current ledger items for '${activeIndustry}'. Operations are in stable standing.

### Reason
- Financial inflows remain balanced with operational costs.
- Profit score is currently optimal.

### Evidence
- **Total Inflow**: ${formatCurrency(baselineRev)}
- **Total Outflow**: ${formatCurrency(totalExpenses)}
- **Net Inflow**: ${formatCurrency(profit)}

### Risk Level
**OPTIMAL STANDING** (Green Indicator)

### Recommended Actions
* Maintain standard cash-management policies.
* Review details on your specific sections like 'AI Loss Detective' or 'Predictive Analytics' for micro anomalies.`;
    }

    // Stream text character-by-character to the DOM to simulate typing
    streamTextToElement(element, htmlContent, onFinishedCallback) {
        element.innerHTML = "";
        let index = 0;
        this.isTyping = true;
        
        // Strip tags for length counting, but render html content gradually
        // To be simple and robust: we can display chunks or simulate typing with a fast interval
        const interval = setInterval(() => {
            if (index < htmlContent.length) {
                // Find next character or HTML tag
                if (htmlContent[index] === '<') {
                    const tagEnd = htmlContent.indexOf('>', index);
                    if (tagEnd !== -1) {
                        index = tagEnd + 1;
                    } else {
                        index++;
                    }
                } else {
                    index++;
                }
                element.innerHTML = htmlContent.substring(0, index);
                
                // Auto-scroll chat vault
                const chatVault = document.getElementById("chat-conversation-vault");
                if (chatVault) chatVault.scrollTop = chatVault.scrollHeight;
            } else {
                clearInterval(interval);
                this.isTyping = false;
                if (onFinishedCallback) onFinishedCallback();
            }
        }, 3);
    }
}
export { formatCurrency };
