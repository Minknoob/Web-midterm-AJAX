const searchInput = document.getElementById("searchInput");
const resultsBody = document.getElementById("resultsBody");
const resultInfo = document.getElementById("resultInfo");
const loading = document.getElementById("loading");
const errorBox = document.getElementById("error");
const connectionDot = document.getElementById("connectionDot");
const connectionText = document.getElementById("connectionText");

let socket;
let reconnectTimer;
let debounceTimer;
let pollSinceId = 0;
let pollRequestCount = 0;
let pollItemCount = 0;
let pollBytes = 0;
let wsMessageCount = 0;
let wsBytes = 0;
let liveCount = 0;
let experimentStart = null;
let experimentTimer = null;

function connectWebSocket() {
  socket = new WebSocket("ws://localhost:3001");
  socket.onopen = () => {
    connectionDot.classList.add("connected");
    connectionText.textContent = "WebSocket connected";
    if (searchInput.value.trim()) sendSearch(searchInput.value.trim());
  };
  socket.onclose = () => {
    connectionDot.classList.remove("connected");
    connectionText.textContent = "Disconnected — reconnecting";
    clearTimeout(reconnectTimer);
    reconnectTimer = setTimeout(connectWebSocket, 1500);
  };
  socket.onerror = () => socket.close();
  socket.onmessage = (event) => {
    wsMessageCount++;
    wsBytes += new Blob([event.data]).size;
    updateCounters();
    const message = JSON.parse(event.data);
    if (message.type === "results") renderResults(message.rows, message.q);
    if (message.type === "new_product") addLiveProduct(message.product, "ws");
    if (message.type === "error") showError(message.message);
  };
}

function sendSearch(q) {
  if (!socket || socket.readyState !== WebSocket.OPEN) return;
  loading.classList.remove("hidden");
  errorBox.classList.add("hidden");
  const sentAt = performance.now();
  socket.send(JSON.stringify({ type: "search", q, sentAt }));
}

function renderResults(rows, q) {
  loading.classList.add("hidden");
  const start = performance.now();
  resultsBody.replaceChildren();
  if (!rows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 5;
    cell.className = "empty";
    cell.textContent = "No products found.";
    row.appendChild(cell);
    resultsBody.appendChild(row);
  } else {
    rows.forEach(product => {
      const row = document.createElement("tr");
      [product.id, product.name, product.category, formatPrice(product.price), product.description || ""].forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value;
        row.appendChild(cell);
      });
      resultsBody.appendChild(row);
    });
  }
  const renderTime = performance.now() - start;
  resultInfo.textContent = `${rows.length} result(s) for "${q}" • DOM render ${renderTime.toFixed(2)} ms`;
}

function addLiveProduct(product, source) {
  liveCount++;
  document.getElementById("liveCount").textContent = liveCount;
  document.getElementById("lastUpdate").textContent = new Date().toLocaleTimeString();
  const list = document.getElementById("liveList");
  if (list.querySelector(".empty")) list.replaceChildren();
  const item = document.createElement("li");
  item.textContent = `#${product.id} ${product.name} — ${formatPrice(product.price)} (${source})`;
  list.prepend(item);
  while (list.children.length > 8) list.lastChild.remove();
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
  loading.classList.add("hidden");
}

function formatPrice(value) {
  return Number(value || 0).toLocaleString("vi-VN") + " VND";
}

searchInput.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => sendSearch(searchInput.value.trim()), 300);
});

async function pollLatest() {
  try {
    const started = performance.now();
    const response = await fetch(`/api/products/latest?since_id=${pollSinceId}`);
    const text = await response.text();
    pollBytes += new Blob([text]).size;
    pollRequestCount++;
    const rows = JSON.parse(text);
    if (rows.length) {
      rows.forEach(product => {
        pollSinceId = Math.max(pollSinceId, product.id);
        pollItemCount++;
        addPollingItem(product);
      });
    }
    updateCounters();
  } catch (error) {
    // Polling continues after a temporary error.
  }
}

function addPollingItem(product) {
  const list = document.getElementById("pollList");
  if (list.querySelector(".empty")) list.replaceChildren();
  const item = document.createElement("li");
  item.textContent = `#${product.id} ${product.name} — ${formatPrice(product.price)}`;
  list.prepend(item);
  while (list.children.length > 8) list.lastChild.remove();
}

setInterval(pollLatest, 2000);

function updateCounters() {
  document.getElementById("pollRequests").textContent = pollRequestCount;
  document.getElementById("pollItems").textContent = pollItemCount;
  document.getElementById("wsMessages").textContent = wsMessageCount;
  document.getElementById("pollBytes").textContent = formatBytes(pollBytes);
  document.getElementById("wsBytes").textContent = formatBytes(wsBytes);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

document.getElementById("startExperiment").addEventListener("click", () => {
  if (experimentTimer) return;
  experimentStart = Date.now();
  const button = document.getElementById("startExperiment");
  button.disabled = true;
  button.textContent = "Experiment running...";
  experimentTimer = setInterval(() => {
    const elapsed = Math.floor((Date.now() - experimentStart) / 1000);
    document.getElementById("elapsed").textContent = `${elapsed}s`;
    if (elapsed >= 60) {
      clearInterval(experimentTimer);
      experimentTimer = null;
      button.disabled = false;
      button.textContent = "Start 60-second experiment";
    }
  }, 250);
});

document.getElementById("resetExperiment").addEventListener("click", () => {
  pollRequestCount = pollItemCount = pollBytes = wsMessageCount = wsBytes = 0;
  document.getElementById("elapsed").textContent = "0s";
  updateCounters();
});

connectWebSocket();
