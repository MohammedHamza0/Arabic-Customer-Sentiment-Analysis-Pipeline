// Global state
let currentData = null;
let charts = {};

// Tailwind/Custom colors for Chart.js
const colors = {
    negative: ['#ef4444', '#b91c1c'], // Red gradient
    positive: ['#10b981', '#047857'], // Green gradient
    neutral: ['#eab308', '#a16207'], // Yellow gradient
    accents: [
        '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', 
        '#ec4899', '#f43f5e', '#f43f5e', '#f97316', '#06b6d4'
    ],
    panel: 'rgba(26, 30, 41, 0.85)',
    border: 'rgba(255, 255, 255, 0.1)',
    text: '#a1aab8'
};

// Setup Chart.js global defaults
Chart.defaults.color = colors.text;
Chart.defaults.font.family = "'Tajawal', sans-serif";

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial Data Load
    fetchData('/api/sample-data');

    // 2. Setup Event Listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Upload Modal Logic
    const modal = document.getElementById('uploadModal');
    const btn = document.getElementById('uploadTrigger');
    const close = document.getElementById('closeModal');
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileUpload');

    btn.onclick = () => modal.classList.remove('hidden');
    close.onclick = () => modal.classList.add('hidden');
    
    // Close modal on outside click
    window.onclick = (e) => {
        if (e.target == modal) modal.classList.add('hidden');
    }

    // Drag and Drop Logic
    dropZone.ondragover = (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    };
    
    dropZone.ondragleave = () => {
        dropZone.classList.remove('dragover');
    };

    dropZone.ondrop = (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    };

    dropZone.onclick = () => fileInput.click();
    
    fileInput.onchange = (e) => {
        if (e.target.files.length) {
            handleFileUpload(e.target.files[0]);
        }
    };

    // Table Search
    document.getElementById('searchInput').addEventListener('input', (e) => {
        renderTable(e.target.value);
    });
}

async function handleFileUpload(file) {
    if (!file.name.endsWith('.csv')) {
        alert('الرجاء رفع ملف CSV فقط'); // Please upload CSV only
        return;
    }

    document.getElementById('uploadModal').classList.add('hidden');
    document.getElementById('loadingOverlay').classList.remove('hidden');

    const formData = new FormData();
    formData.append('file', file);

    try {
        const response = await fetch('http://localhost:8000/api/analyze', {
            method: 'POST',
            body: formData
        });

        if (!response.ok) throw new Error('Network response was not ok');
        
        const data = await response.json();
        updateDashboard(data);
    } catch (error) {
        console.error('Error uploading file:', error);
        alert('حدث خطأ أثناء معالجة الملف. لعله لا يتطابق مع الهيكل المطلوب.');
    } finally {
        document.getElementById('loadingOverlay').classList.add('hidden');
    }
}

async function fetchData(endpoint) {
    try {
        const response = await fetch(`http://localhost:8000${endpoint}`);
        if (!response.ok) throw new Error('Network response was not ok');
        const data = await response.json();
        updateDashboard(data);
    } catch (error) {
        console.error('Fetch error:', error);
        // Display zero state if server is not reachable
    }
}

function updateDashboard(data) {
    currentData = data;
    
    // 1. Update KPIs with animation
    animateValue('kpiTotal', 0, data.total_comments, 1000);
    animateValue('kpiOrders', 0, data.unique_orders, 1000);
    animateValue('kpiNegative', 0, data.negative_percentage, 1000, true);

    // 2. Render Charts
    renderSentimentChart(data.sentiment_distribution);
    renderCategoriesChart(data.top_categories);
    renderSubCategoriesChart(data.top_sub_categories);

    // 3. Render Table
    renderTable();
}

function animateValue(id, start, end, duration, isFloat = false) {
    const obj = document.getElementById(id);
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        // easeOutQuart ease
        const ease = 1 - Math.pow(1 - progress, 4);
        
        const current = start + (end - start) * ease;
        obj.innerHTML = isFloat ? current.toFixed(1).toLocaleString('ar-SA') : Math.floor(current).toLocaleString('ar-SA');
        
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

// Chart Builders
function renderSentimentChart(sentimentData) {
    const ctx = document.getElementById('sentimentChart').getContext('2d');
    if (charts.sentiment) charts.sentiment.destroy();

    const labels = Object.keys(sentimentData);
    const data = Object.values(sentimentData);
    
    // Map colors based on label
    const bgColors = labels.map(l => {
        if(l.includes('سلبي')) return colors.negative[0];
        if(l.includes('ايجابي')) return colors.positive[0];
        return colors.neutral[0];
    });

    charts.sentiment = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: bgColors,
                borderWidth: 0,
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '75%',
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: colors.text, padding: 20, font: { size: 14 } }
                }
            }
        }
    });
}

function renderCategoriesChart(categoriesData) {
    const ctx = document.getElementById('categoriesChart').getContext('2d');
    if (charts.categories) charts.categories.destroy();

    const labels = categoriesData.map(d => d.category);
    const data = categoriesData.map(d => d.count);

    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, colors.accents[0]); // Blue
    gradient.addColorStop(1, colors.accents[2]); // Purple

    charts.categories = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'عدد المشاكل',
                data: data,
                backgroundColor: gradient,
                borderRadius: 6,
                barThickness: 'flex',
                maxBarThickness: 40
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: 'x', // Horizontal bars
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false, drawBorder: false },
                    ticks: { font: { size: 11 }, autoSkip: false, maxRotation: 45, minRotation: 45 }
                },
                y: {
                    grid: { color: colors.border },
                    beginAtZero: true
                }
            }
        }
    });
}

function renderSubCategoriesChart(subCatsData) {
    const ctx = document.getElementById('subCategoriesChart').getContext('2d');
    if (charts.subCategories) charts.subCategories.destroy();

    const labels = subCatsData.map(d => d.sub_category);
    const data = subCatsData.map(d => d.count);

    const gradient = ctx.createLinearGradient(0, 0, 800, 0);
    gradient.addColorStop(0, colors.accents[3]); 
    gradient.addColorStop(1, colors.accents[5]); 

    charts.subCategories = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'عدد المشاكل',
                data: data,
                borderColor: colors.accents[5],
                backgroundColor: 'rgba(236, 72, 153, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: colors.accents[3],
                pointRadius: 4,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false, drawBorder: false },
                    ticks: { font: { size: 11 } }
                },
                y: {
                    grid: { color: colors.border },
                    beginAtZero: true
                }
            }
        }
    });
}

function renderTable(searchTerm = '') {
    if (!currentData || !currentData.samples) return;

    const tbody = document.getElementById('tableBody');
    tbody.innerHTML = '';

    let data = currentData.samples;
    
    // Filter
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        data = data.filter(row => {
            return (row.original_comment && row.original_comment.toLowerCase().includes(term)) ||
                   (row.category && row.category.toLowerCase().includes(term)) ||
                   (row.sub_category && row.sub_category.toLowerCase().includes(term)) ||
                   (row.order_id && row.order_id.toString().includes(term));
        });
    }

    // Limit to 50 rows for performance
    data.slice(0, 50).forEach(row => {
        const tr = document.createElement('tr');
        
        let sentimentClass = 'badge-neutral';
        if (row.sentiment && row.sentiment.includes('سلبي')) sentimentClass = 'badge-negative';
        if (row.sentiment && row.sentiment.includes('ايجابي')) sentimentClass = 'badge-positive';

        tr.innerHTML = `
            <td>#${row.order_id || '---'}</td>
            <td class="comment-cell">${row.original_comment || ''}</td>
            <td><span class="badge ${sentimentClass}">${row.sentiment || '---'}</span></td>
            <td>${row.category || '---'}</td>
            <td>${row.sub_category || '---'}</td>
            <td class="desc-cell">${row.description || '---'}</td>
        `;
        tbody.appendChild(tr);
    });
}
