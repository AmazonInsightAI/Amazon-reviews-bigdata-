const API = "http://localhost:5000";

// --- NAVIGATION ---
function switchTab(tab) {
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));

  document.getElementById(`tab-${tab}`).classList.add("active");
  event.currentTarget.classList.add("active");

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

// --- HEADER STATS ---
async function updateHeaderStats() {
  try {
    const res = await fetch(`${API}/stats`);
    const data = await res.json();
    document.getElementById("total-positive").textContent = data.positive;
    document.getElementById("total-negative").textContent = data.negative;
  } catch (e) {
    console.error("Stats error:", e);
  }
}

// --- LIVE FEED (mode online) ---
let seenIds = new Set();

async function fetchLivePredictions() {
  try {
    const res = await fetch(`${API}/predictions`);
    const data = await res.json();

    const feed = document.getElementById("live-feed");

    // on affiche uniquement les nouveaux
    const newItems = data.filter(d => !seenIds.has(d.Id));

    newItems.reverse().forEach(item => {
      seenIds.add(item.Id);

      const sentiment = item.sentiment_label;
      const cls = sentiment === "Positive" ? "positive" : "negative";

      const card = document.createElement("div");
      card.className = `review-card ${cls}`;
      card.innerHTML = `
        <div class="card-header">
          <span class="product-id">📦 ${item.ProductId || "N/A"}</span>
          <span class="sentiment-badge ${cls}">${sentiment}</span>
        </div>
        <p class="card-text">${item.Text || ""}</p>
        <div class="card-footer">🕒 ${item.timestamp || ""} &nbsp;|&nbsp; ⭐ Score: ${item.Score || "?"}</div>
      `;

      // nouvelles cartes en haut
      feed.prepend(card);
    });

  } catch (e) {
    console.error("Live feed error:", e);
  }
}

// --- OFFLINE CHARTS ---
let chartsLoaded = false;

async function loadOfflineCharts() {
  if (chartsLoaded) return;
  chartsLoaded = true;

  try {
    const [statsRes, predsRes] = await Promise.all([
      fetch(`${API}/stats`),
      fetch(`${API}/predictions`)
    ]);

    const stats = await statsRes.json();
    const preds = await predsRes.json();

    renderDonut(stats);
    renderDateChart(preds);

  } catch (e) {
    console.error("Offline charts error:", e);
  }
}

 

// donut global
function renderDonut(stats) {
  new Chart(document.getElementById("chart-donut"), {
    type: "doughnut",
    data: {
      labels: ["Positif", "Négatif"],
      datasets: [{
        data: [stats.positive, stats.negative],
        backgroundColor: ["rgba(0,255,136,0.7)", "rgba(255,77,109,0.7)"],
        borderColor: ["#00ff88", "#ff4d6d"],
        borderWidth: 2
      }]
    },
    options: {
      plugins: {
        legend: { labels: { color: "#e0e6f0" } }
      }
    }
  });
}

// barres par date
function renderDateChart(preds) {
  // grouper par date
  const grouped = {};
  preds.forEach(p => {
    const date = p.timestamp ? p.timestamp.split("T")[0] : "unknown";
    if (!grouped[date]) grouped[date] = { Positive: 0, Negative: 0 };
    grouped[date][p.sentiment_label]++;
  });

  const labels = Object.keys(grouped).sort();
  const positives = labels.map(d => grouped[d].Positive || 0);
  const negatives = labels.map(d => grouped[d].Negative || 0);

  new Chart(document.getElementById("chart-date"), {
    type: "bar",
    data: {
      labels,
      datasets: [
        {
          label: "Positif",
          data: positives,
          backgroundColor: "rgba(0,255,136,0.6)",
          borderRadius: 6
        },
        {
          label: "Négatif",
          data: negatives,
          backgroundColor: "rgba(255,77,109,0.6)",
          borderRadius: 6
        }
      ]
    },
    options: {
      plugins: { legend: { labels: { color: "#e0e6f0" } } },
      scales: {
        x: { ticks: { color: "#6b7a99" }, grid: { color: "rgba(255,255,255,0.05)" } },
        y: { ticks: { color: "#6b7a99" }, grid: { color: "rgba(255,255,255,0.05)" } }
      }
    }
  });
}

// donut produit
function renderProductChart(data) {
  new Chart(document.getElementById("chart-product"), {
    type: "doughnut",
    data: {
      labels: ["Positif", "Négatif"],
      datasets: [{
        data: [data.positive, data.negative],
        backgroundColor: ["rgba(0,212,255,0.7)", "rgba(255,77,109,0.7)"],
        borderColor: ["#00d4ff", "#ff4d6d"],
        borderWidth: 2
      }]
    },
    options: {
        responsive: true,
        maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: "#e0e6f0" } },
        title: {
          display: true,
          text: `Produit B001E4KFG0`,
          color: "#00d4ff"
        }
      }
    }
  });
}

// --- INIT ---
updateHeaderStats();
fetchLivePredictions();

// polling toutes les 2 secondes
setInterval(() => {
  fetchLivePredictions();
  updateHeaderStats();
}, 2000);