/* ========================================================
   GLOBAL UTIL HELPERS, FORM SANITIZERS & VALIDATION
   ======================================================== */

// XSS Sanitizer
export function sanitizeInput(str) {
    if (typeof str !== 'string') return str;
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/\//g, '&#x2F;');
}

// Currency Formatter supporting localization rules
export function formatCurrency(amount, currencyCode = 'INR') {
    const numericAmount = Number(amount) || 0;
    
    if (currencyCode === 'INR') {
        // Custom Indian Rupee commas formatting (e.g. 1,00,000)
        return '₹' + Math.round(numericAmount).toLocaleString('en-IN');
    } else {
        return '$' + Math.round(numericAmount).toLocaleString('en-US');
    }
}

// Date Formatter
export function formatDate(dateString) {
    if (!dateString) return '';
    try {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    } catch (e) {
        return dateString;
    }
}

// Validation Utilities
export function validateEmail(email) {
    const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return re.test(String(email).toLowerCase());
}

export function validateAmount(amount) {
    const val = Number(amount);
    return !isNaN(val) && val > 0;
}

// Generates unique short IDs
export function generateUniqueId(prefix = 'id') {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
}
