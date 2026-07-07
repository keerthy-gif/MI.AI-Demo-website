/* ========================================================
   EXPENSES TRANSACTION MODULE (CRUD, FILTERS, OCR & EXPORTS)
   ======================================================== */

import { formatCurrency, generateUniqueId } from './utils.js';

export const industryCategories = {
    restaurant: ["Vegetables", "Meat", "Milk", "Cooking Oil", "Staff Salary", "Electricity", "Water", "Gas", "Rent", "Delivery Charges", "Cleaning", "Marketing", "Maintenance"],
    retail: ["Stock Purchase", "Supplier Payment", "Transport", "Rent", "Electricity", "Salary", "Packaging", "Marketing"],
    manufacturing: ["Raw Materials", "Machinery Maintenance", "Factory Electricity", "Fuel", "Labor", "Transportation", "Packaging"],
    realestate: ["Property Marketing", "Staff Salary", "Legal Fees", "Office Rent", "Travel", "Documentation", "Maintenance"],
    marketing: ["Advertisement Cost", "Employee Salary", "Software Subscription", "Internet", "Office Rent"],
    clothing: ["Inventory Purchase", "Supplier Cost", "Rent", "Salary", "Electricity", "Packaging", "Marketing"],
    jobs: ["Server Cost", "Marketing", "Recruitment Team Salary", "Cloud Storage", "Office Rent"]
};

export class ExpensesModule {
    constructor(storageEngine) {
        this.storage = storageEngine;
        this.currentExpenses = [];
        this.activeIndustry = 'restaurant';
    }

    async loadExpenses(industryKey) {
        this.activeIndustry = industryKey;
        this.currentExpenses = await this.storage.getExpenses(industryKey);
        return this.currentExpenses;
    }

    getExpensesList() {
        return this.currentExpenses;
    }

    // Set Category inputs in form modal dynamically
    populateCategorySelectors() {
        const catFilter = document.getElementById("exp-filter-category");
        const formCat = document.getElementById("form-category");
        
        if (catFilter) {
            catFilter.innerHTML = '<option value="ALL">All Categories</option>';
            industryCategories[this.activeIndustry].forEach(cat => {
                catFilter.innerHTML += `<option value="${cat}">${cat}</option>`;
            });
        }

        if (formCat) {
            formCat.innerHTML = '';
            industryCategories[this.activeIndustry].forEach(cat => {
                formCat.innerHTML += `<option value="${cat}">${cat}</option>`;
            });
        }
    }

    // Render Transaction lists inside standard table rows
    renderTable(onStateChangedCallback) {
        const tbody = document.getElementById("expense-table-rows");
        if (!tbody) return;

        const searchTerm = document.getElementById("exp-search")?.value.toLowerCase() || "";
        const catFilter = document.getElementById("exp-filter-category")?.value || "ALL";
        const dateFilter = document.getElementById("exp-filter-date")?.value || "ALL";

        tbody.innerHTML = "";

        // Filtering logic
        let filtered = this.currentExpenses.filter(item => {
            const matchSearch = item.title.toLowerCase().includes(searchTerm) || 
                                item.category.toLowerCase().includes(searchTerm);
            const matchCat = (catFilter === "ALL") || (item.category === catFilter);
            
            let matchDate = true;
            if (dateFilter === 'today') {
                const todayStr = new Date().toISOString().split('T')[0];
                matchDate = (item.date === todayStr);
            } else if (dateFilter === '30days') {
                const diffTime = Math.abs(new Date() - new Date(item.date));
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                matchDate = (diffDays <= 30);
            }

            return matchSearch && matchCat && matchDate;
        });

        // Run aggregations
        const todayStr = new Date().toISOString().split('T')[0];
        let sumToday = filtered.filter(e => e.date === todayStr).reduce((s, c) => s + c.amount, 0);
        let sumMonth = filtered.reduce((s, c) => s + c.amount, 0);

        // Update cards
        const cardToday = document.getElementById("calc-exp-today");
        const cardWeekly = document.getElementById("calc-exp-weekly");
        const cardMonthly = document.getElementById("calc-exp-monthly");
        const cardYearly = document.getElementById("calc-exp-yearly");

        if (cardToday) cardToday.innerText = formatCurrency(sumToday);
        if (cardWeekly) cardWeekly.innerText = formatCurrency(Math.round(sumMonth * 0.23));
        if (cardMonthly) cardMonthly.innerText = formatCurrency(sumMonth);
        if (cardYearly) cardYearly.innerText = formatCurrency(Math.round(sumMonth * 11.8));

        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="p-8 text-center text-slate-500">No matching tracking data found in historical ledger parameters.</td></tr>`;
            return;
        }

        filtered.forEach(item => {
            tbody.innerHTML += `
                <tr class="hover:bg-slate-900/40 transition-colors border-b border-slate-900">
                    <td class="p-4 font-bold text-slate-100" data-label="Merchant/Item">${item.title}</td>
                    <td class="p-4" data-label="Category"><span class="bg-slate-900 border border-slate-800 text-slate-300 font-mono px-2.5 py-1 rounded-md text-[10px]">${item.category}</span></td>
                    <td class="p-4 text-slate-400 font-medium" data-label="Effective Date">${item.date}</td>
                    <td class="p-4 font-black text-pink-400" data-label="Amount">${formatCurrency(item.amount)}</td>
                    <td class="p-4 text-right space-x-2" data-label="Actions">
                        <button onclick="editExpenseRecord('${item.id}')" class="text-indigo-400 hover:text-indigo-300 transition-colors p-1" title="Edit Line Item"><i class="fa-solid fa-pen"></i></button>
                        <button onclick="deleteExpenseRecord('${item.id}')" class="text-rose-400 hover:text-rose-300 transition-colors p-1" title="Purge Record"><i class="fa-solid fa-trash-can"></i></button>
                    </td>
                </tr>
            `;
        });
    }

    // CRUD - Create / Update
    async saveRecord(id, title, category, amount, date, onStateChangedCallback) {
        if (id) {
            // Update
            const index = this.currentExpenses.findIndex(item => item.id === id);
            if (index !== -1) {
                this.currentExpenses[index] = { id, title, category, amount: Number(amount), date };
            }
        } else {
            // Add
            const newId = generateUniqueId('exp');
            this.currentExpenses.unshift({ id: newId, title, category, amount: Number(amount), date });
        }

        await this.storage.saveExpenses(this.activeIndustry, this.currentExpenses);
        onStateChangedCallback();
    }

    // CRUD - Delete
    async deleteRecord(id, onStateChangedCallback) {
        this.currentExpenses = this.currentExpenses.filter(e => e.id !== id);
        await this.storage.saveExpenses(this.activeIndustry, this.currentExpenses);
        onStateChangedCallback();
    }

    // Exports Ledger Data
    exportData(format) {
        let headers = "Item,Category,Date,Amount\n";
        let content = headers + this.currentExpenses.map(e => `"${e.title}","${e.category}","${e.date}",${e.amount}`).join("\n");
        let blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
        let url = URL.createObjectURL(blob);
        let link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `MarketIntel_Ledger_${this.activeIndustry}_${Date.now()}.${format === 'csv' ? 'csv' : 'txt'}`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // OCR mock receipt scan handler
    mockOcrScan(event, afterOcrFinishedCallback) {
        const file = event.target.files[0];
        if (!file) return;

        // Visual loading loader screen
        const modal = document.getElementById("expense-entry-modal");
        const modalHeadline = document.getElementById("modal-headline");
        
        alert("OCR Engine processing uploaded matrix... Reading transaction parameters...");
        
        setTimeout(() => {
            const list = industryCategories[this.activeIndustry];
            
            // Auto fill fields
            document.getElementById("form-expense-id").value = "";
            document.getElementById("form-title").value = "OCR Auto: " + file.name.split('.')[0] + " Receipt";
            document.getElementById("form-category").value = list[0];
            document.getElementById("form-amount").value = Math.floor(Math.random() * 12000) + 1500;
            document.getElementById("form-date").value = new Date().toISOString().split('T')[0];
            
            if (modalHeadline) modalHeadline.innerText = "OCR Extracted Ledger Entry";
            if (modal) modal.classList.remove("hidden");
            
            if (afterOcrFinishedCallback) afterOcrFinishedCallback();
        }, 1200);
    }
}
