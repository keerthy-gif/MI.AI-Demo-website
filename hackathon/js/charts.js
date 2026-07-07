/* ========================================================
   CHART.JS VISUALIZATION CONTROLLER (INTEGRATED THEMING)
   ======================================================== */

export class ChartModule {
    constructor() {
        this.trendChart = null;
        this.pieChart = null;
    }

    // Standard Grid Color Palette Configuration
    getColors(isLight) {
        return {
            gridColor: isLight ? 'rgba(0, 0, 0, 0.05)' : '#1e293b',
            textColor: isLight ? '#475569' : '#94a3b8',
            primaryColor: '#6366f1',
            forecastColor: '#ec4899'
        };
    }

    buildInteractiveCharts(expensesList, baselineRev, isLight = false) {
        const ctxTrend = document.getElementById("mainTrendChart");
        const ctxPie = document.getElementById("expensePieChart");

        if (!ctxTrend || !ctxPie) return;

        const colors = this.getColors(isLight);

        // Destroy previous instances
        if (this.trendChart) this.trendChart.destroy();
        if (this.pieChart) this.pieChart.destroy();

        // 1. Trend Line Chart actuals vs forecast
        const trendCtx = ctxTrend.getContext("2d");
        const fillGrad = trendCtx.createLinearGradient(0, 0, 0, 220);
        fillGrad.addColorStop(0, isLight ? 'rgba(99, 102, 241, 0.15)' : '#6366f140');
        fillGrad.addColorStop(1, 'rgba(99, 102, 241, 0)');

        const totalExp = expensesList.reduce((acc, c) => acc + c.amount, 0);

        this.trendChart = new Chart(trendCtx, {
            type: 'line',
            data: {
                labels: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Current', 'Proj F1', 'Proj F2'],
                datasets: [
                    {
                        label: 'Actual Revenue',
                        data: [baselineRev*0.8, baselineRev*0.85, baselineRev*0.9, baselineRev*0.95, baselineRev, null, null],
                        borderColor: colors.primaryColor,
                        borderWidth: 3,
                        backgroundColor: fillGrad,
                        fill: true,
                        tension: 0.4,
                        pointRadius: 4
                    },
                    {
                        label: 'AI Forecaster Projections',
                        data: [null, null, null, null, baselineRev, baselineRev*1.04, baselineRev*1.09],
                        borderColor: colors.forecastColor,
                        borderWidth: 2,
                        borderDash: [6, 4],
                        fill: false,
                        tension: 0.4,
                        pointRadius: 3
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        grid: { color: colors.gridColor },
                        ticks: { color: colors.textColor, font: { size: 9 } }
                    },
                    x: {
                        grid: { display: false },
                        ticks: { color: colors.textColor, font: { size: 9 } }
                    }
                }
            }
        });

        // 2. Category Pie (Doughnut) Chart
        let catMap = {};
        expensesList.forEach(e => {
            catMap[e.category] = (catMap[e.category] || 0) + e.amount;
        });

        let labels = Object.keys(catMap);
        let values = Object.values(catMap);

        if (labels.length === 0) {
            labels = ["Operational Slices"];
            values = [100];
        }

        // Identify and update top overhead indicator
        let maxVal = Math.max(...values);
        let maxIdx = values.indexOf(maxVal);
        const overheadBadge = document.getElementById("top-overhead-badge");
        if (overheadBadge) {
            overheadBadge.innerText = `${labels[maxIdx]} (${((maxVal / (totalExp || 1)) * 100).toFixed(0)}%)`;
        }

        this.pieChart = new Chart(ctxPie.getContext("2d"), {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#06b6d4', '#a855f7', '#14b8a6'],
                    borderWidth: 0,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '75%',
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
}
