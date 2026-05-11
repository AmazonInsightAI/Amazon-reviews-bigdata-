const API = "http://localhost:5000";

Chart.defaults.color = "#6b7280";
Chart.defaults.font.family = "'Inter', 'Segoe UI', Arial, sans-serif";
Chart.defaults.plugins.legend.labels.usePointStyle = true;

function getProductName(product) {
  if (typeof product === "object" && product !== null) {
    return product.ProductName
      || product.product_name
      || product.ProductTitle
      || product.title
      || product.ProductId
      || "Produit inconnu";
  }

  return product || "Produit inconnu";
}

function getDateKey(timestamp) {
  if (!timestamp) return null;

  const rawDate = String(timestamp).split(/[T\s]/)[0];
  const parsed = new Date(rawDate);

  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toISOString().slice(0, 10);
}

function addDays(dateKey, days) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + days);

  return date.toISOString().slice(0, 10);
}

function getDateRange(startDate, endDate) {
  const dates = [];
  const current = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  while (current <= end) {
    dates.push(current.toISOString().slice(0, 10));
    current.setDate(current.getDate() + 1);
  }

  return dates;
}

function getSentimentKey(item) {
  const raw = String(
    item.sentiment_label
    || item.sentiment
    || item.label
    || ""
  ).trim().toLowerCase();

  if (["positive", "positif", "pos"].includes(raw)) return "Positive";
  if (["negative", "negatif", "neg"].includes(raw)) return "Negative";

  const prediction = Number(item.prediction);
  if (!Number.isNaN(prediction)) return prediction >= 0.5 ? "Positive" : "Negative";

  return null;
}

function switchTab(tab, button) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

  document.getElementById(`tab-${tab}`).classList.add("active");
  button.classList.add("active");

  document.getElementById("page-title").textContent =
    tab === "online" ? "Live Stream" : "Analytics";

  if (tab === "offline") loadOfflineCharts();
}

function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const main = document.querySelector(".main");
  sidebar.classList.toggle("hidden");
  sidebar.classList.toggle("visible");
  main.classList.toggle("expanded");
}

async function updateHeaderStats() {
  try {
    const res = await fetch(`${API}/stats`);
    const data = await res.json();
    const total = Number(data.positive || 0) + Number(data.negative || 0);
    const positiveRate = total ? Math.round((Number(data.positive || 0) / total) * 100) : 0;

    document.getElementById("total-positive").textContent = data.positive;
    document.getElementById("total-negative").textContent = data.negative;
    document.getElementById("total-reviews").textContent = total;
    document.getElementById("positive-rate").textContent = `${positiveRate}%`;
    document.getElementById("negative-total-card").textContent = data.negative;
    document.getElementById("analytics-rate").textContent = `${positiveRate}%`;
    document.getElementById("last-update").textContent = new Date().toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit"
    });
  } catch (e) {
    console.error("Stats error:", e);
  }
}

let seenIds = new Set();
let allPredictions = [];

function setApiHealth(isOnline) {
  const health = document.getElementById("api-health");
  const text = document.getElementById("api-health-text");
  health.classList.toggle("offline", !isOnline);
  text.textContent = isOnline ? "API connectee" : "API indisponible";
}

async function fetchLivePredictions() {
  try {
    const res = await fetch(`${API}/predictions`);
    const data = await res.json();
    setApiHealth(true);
    allPredictions = data;
    updatePredictionInsights(data);
    renderLiveFeed();
  } catch (e) {
    setApiHealth(false);
    console.error("Live feed error:", e);
  }
}

function renderLiveFeed() {
  const feed = document.getElementById("live-feed");
  const sort = document.getElementById("sort-filter").value;
  const limit = document.getElementById("limit-filter").value;
  const sorted = [...allPredictions].sort((a, b) => {
    if (sort === "oldest") return new Date(a.timestamp || 0) - new Date(b.timestamp || 0);
    if (sort === "score-desc") return Number(b.Score || 0) - Number(a.Score || 0);
    if (sort === "score-asc") return Number(a.Score || 0) - Number(b.Score || 0);
    return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
  });
  const visibleItems = limit === "all" ? sorted : sorted.slice(0, Number(limit));

  feed.innerHTML = "";
  visibleItems.forEach(item => {
    seenIds.add(item.Id);

    const sentiment = getSentimentKey(item);
    const sentimentLabel = sentiment === "Positive" ? "Positive" : "Negative";
    const cls = sentiment === "Positive" ? "positive" : "negative";
    const productName = getProductName(item);

    const card = document.createElement("div");
    card.className = `review-card ${cls}`;
    card.dataset.sentiment = cls;
    card.dataset.search = `${productName} ${item.ProductId || ""} ${item.Text || ""}`.toLowerCase();
    card.innerHTML = `
      <div class="card-header">
        <span class="product-id">${productName}</span>
        <span class="sentiment-badge ${cls}">${sentimentLabel}</span>
      </div>
      <p class="card-text">${item.Text || ""}</p>
      <div class="card-footer">
        <span>${item.timestamp || "Timestamp indisponible"}</span>
        <span>Score: ${item.Score || "?"}</span>
      </div>
    `;

    feed.appendChild(card);
  });

  applyFeedFilters();
}

function applyFeedFilters() {
  const query = document.getElementById("review-search").value.trim().toLowerCase();
  const sentiment = document.getElementById("sentiment-filter").value;
  let visibleCount = 0;

  document.querySelectorAll(".review-card").forEach(card => {
    const matchesText = !query || card.dataset.search.includes(query);
    const matchesSentiment = sentiment === "all" || card.dataset.sentiment === sentiment;
    const isVisible = matchesText && matchesSentiment;
    card.classList.toggle("hidden", !isVisible);
    if (isVisible) visibleCount++;
  });

  document.getElementById("empty-state").classList.toggle("visible", visibleCount === 0);
}

function updatePredictionInsights(preds) {
  const total = preds.length;
  const positive = preds.filter(p => getSentimentKey(p) === "Positive").length;
  const negative = preds.filter(p => getSentimentKey(p) === "Negative").length;
  const positiveWidth = total ? Math.round((positive / total) * 100) : 50;
  const scores = preds.map(p => Number(p.Score)).filter(score => !Number.isNaN(score));
  const avgScore = scores.length
    ? (scores.reduce((sum, score) => sum + score, 0) / scores.length).toFixed(1)
    : "0.0";
  const productCounts = {};
  const dayCounts = {};

  preds.forEach(p => {
    const product = getProductName(p);
    const day = getDateKey(p.timestamp) || "unknown";
    productCounts[product] = (productCounts[product] || 0) + 1;
    dayCounts[day] = (dayCounts[day] || 0) + 1;
  });

  const topProductEntry = Object.entries(productCounts).sort((a, b) => b[1] - a[1])[0] || ["N/A", 0];
  const maxDayVolume = Math.max(0, ...Object.values(dayCounts));
  const majorSentiment = positive >= negative ? "Positif" : "Negatif";

  document.getElementById("positive-meter").style.width = `${positiveWidth}%`;
  document.getElementById("balance-label").textContent = `${positive} / ${negative}`;
  document.getElementById("avg-score").textContent = avgScore;
  document.getElementById("top-product").textContent = topProductEntry[0];
  document.getElementById("top-product-count").textContent = `${topProductEntry[1]} reviews`;
  document.getElementById("days-count").textContent = Object.keys(dayCounts).length;
  document.getElementById("max-day-volume").textContent = maxDayVolume;
  document.getElementById("analytics-top-product").textContent = topProductEntry[0];
  document.getElementById("summary-product").textContent = topProductEntry[0];
  document.getElementById("summary-score").textContent = avgScore;
  document.getElementById("summary-sentiment").textContent = majorSentiment;
  renderProductRanking(productCounts);
}

function renderProductRanking(productCounts) {
  const ranking = document.getElementById("product-ranking");
  const entries = Object.entries(productCounts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = Math.max(1, ...entries.map(([, count]) => count));

  ranking.innerHTML = entries.map(([product, count]) => `
    <div class="ranking-row">
      <strong title="${product}">${product}</strong>
      <span>${count}</span>
      <div class="ranking-bar"><i style="width: ${Math.round((count / max) * 100)}%"></i></div>
    </div>
  `).join("");
}

function exportCsv() {
  const rows = [
    ["ProductName", "ProductId", "Sentiment", "Score", "Timestamp", "Text"],
    ...allPredictions.map(item => [
      getProductName(item),
      item.ProductId || "",
      item.sentiment_label || "",
      item.Score || "",
      item.timestamp || "",
      item.Text || ""
    ])
  ];
  const csv = rows
    .map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "amazon-reviews-predictions.csv";
  link.click();
  URL.revokeObjectURL(link.href);
}

let chartsLoaded = false;
let dateChart = null;
let donutChart = null;

async function loadOfflineCharts() {
  try {
    const [statsRes, predsRes] = await Promise.all([
      fetch(`${API}/stats`),
      fetch(`${API}/predictions`)
    ]);

    const stats = await statsRes.json();
    const preds = await predsRes.json();

    updatePredictionInsights(preds);
    renderDonut(stats);
    renderDateChart(preds);
    chartsLoaded = true;
  } catch (e) {
    console.error("Offline charts error:", e);
  }
}

function renderDonut(stats) {
  if (donutChart) donutChart.destroy();

  donutChart = new Chart(document.getElementById("chart-donut"), {
    type: "doughnut",
    data: {
      labels: ["Positif", "Negatif"],
      datasets: [{
        data: [stats.positive, stats.negative],
        backgroundColor: ["#0f766e", "#be123c"],
        borderColor: "#ffffff",
        borderWidth: 4,
        hoverOffset: 6
      }]
    },
    options: {
      cutout: "68%",
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            padding: 18
          }
        }
      }
    }
  });
}

function renderDateChart(preds) {
  const grouped = {};
  preds.forEach(p => {
    const date = getDateKey(p.timestamp);
    if (!date) return;
    if (!grouped[date]) grouped[date] = { Positive: 0, Negative: 0 };
    const sentiment = getSentimentKey(p);
    if (!sentiment) return;
    grouped[date][sentiment]++;
  });

  const availableDates = Object.keys(grouped).sort();
  const labels = availableDates.length
    ? availableDates
    : [new Date().toISOString().slice(0, 10)];
  const positives = labels.map(d => grouped[d]?.Positive || 0);
  const negatives = labels.map(d => grouped[d]?.Negative || 0);

  if (dateChart) dateChart.destroy();

  dateChart = new Chart(document.getElementById("chart-date"), {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Positif",
          data: positives,
          backgroundColor: "#0f766e",
          hoverBackgroundColor: "#115e59",
          borderRadius: 6,
          categoryPercentage: 0.75,
          barPercentage: 0.9,
          maxBarThickness: 34
        },
        {
          label: "Negatif",
          data: negatives,
          backgroundColor: "#be123c",
          hoverBackgroundColor: "#9f1239",
          borderRadius: 6,
          categoryPercentage: 0.75,
          barPercentage: 0.9,
          maxBarThickness: 34
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            boxWidth: 10,
            boxHeight: 10,
            padding: 18
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            autoSkip: true,
            maxTicksLimit: 16,
            minRotation: 50,
            maxRotation: 50,
            color: "#6b7280",
            callback: function(value) {
              return this.getLabelForValue(value);
            }
          }
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(1, ...positives, ...negatives),
          border: { display: false },
          grid: { color: "#e9d5ff" },
          ticks: { precision: 0, color: "#6b7280" }
        }
      }
    }
  });
}

updateHeaderStats();
fetchLivePredictions();

document.getElementById("review-search").addEventListener("input", applyFeedFilters);
document.getElementById("sentiment-filter").addEventListener("change", applyFeedFilters);
document.getElementById("sort-filter").addEventListener("change", renderLiveFeed);
document.getElementById("limit-filter").addEventListener("change", renderLiveFeed);
document.getElementById("export-csv").addEventListener("click", exportCsv);

setInterval(() => {
  fetchLivePredictions();
  updateHeaderStats();
}, 2000);
