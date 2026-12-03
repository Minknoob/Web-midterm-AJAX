(() => {
    const input = document.getElementById('searchInput');
    const grid = document.getElementById('productGrid');
    const resultCount = document.getElementById('resultCount');
    const form = document.getElementById('wsSearchForm');
    const status = document.getElementById('resultInfo');
    const loading = document.getElementById('loading');
    const errorBox = document.getElementById('error');
    const dot = document.getElementById('connectionDot');
    const connectionText = document.getElementById('connectionText');
    let socket;
    let debounceTimer;
    let reconnectTimer;
    let requestSequence = 0;
    let latestRequestId = 0;
    let liveCount = 0;
    let experimentActive = false;
    let experimentStart = 0;
    let experimentTimer = null;
    let startingExperiment = false;
    let messageCount = 0;
    let receivedBytes = 0;
    let latencyTotal = 0;
    let latencySamples = 0;
    const searchStarts = new Map();

    const byId = (id) => document.getElementById(id);
    const formatBytes = (n) => n < 1024 ? `${n} B` : `${(n / 1024).toFixed(2)} KB`;
    const formatPrice = (value) => {
        const amount = Number(value || 0);
        return `$${Number.isFinite(amount) ? Math.round(amount).toLocaleString('en-US') : '0'}`;
    };
    const formatMs = (value) => Number.isFinite(Number(value)) ? `${Number(value).toFixed(2)} ms` : '—';

    async function setNodeExperimentState(action) {
        const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || '';
        const response = await fetch(`/api/experiment/${action}`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'X-CSRF-TOKEN': csrfToken,
            },
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(payload.message || `Could not ${action} Experiment 3 (HTTP ${response.status}).`);
        }
        return payload;
    }

    function renderRows(rows, q) {
        window.ProductUI.render(rows, grid, resultCount, q);
        status.textContent = '';
        loading.classList.add('hidden');
    }

    function recordSearchMetrics(message, raw, requestId, sentAt, responseReceivedAt) {
        const domUpdateMs = performance.now() - responseReceivedAt;
        const totalMs = performance.now() - sentAt;
        const responseMs = responseReceivedAt - sentAt;
        const payloadBytes = new Blob([raw]).size;
        const serverMs = Number(message.serverProcessingMs);
        const prefix = `ws-search-${requestId}`;

        performance.mark(`${prefix}-received`, { startTime: responseReceivedAt });
        performance.mark(`${prefix}-rendered`);
        performance.measure(`${prefix}-response`, `${prefix}-sent`, `${prefix}-received`);
        performance.measure(`${prefix}-dom-update`, `${prefix}-received`, `${prefix}-rendered`);
        performance.measure(`${prefix}-end-to-end`, `${prefix}-sent`, `${prefix}-rendered`);

        byId('searchResponseTime').textContent = formatMs(responseMs);
        byId('searchServerTime').textContent = Number.isFinite(serverMs) ? formatMs(serverMs) : '—';
        byId('searchDomTime').textContent = formatMs(domUpdateMs);
        byId('searchTotalTime').textContent = formatMs(totalMs);
        byId('searchPayloadBytes').textContent = formatBytes(payloadBytes);

        console.table({
            method: 'websocket',
            query: message.q || '',
            rows: Array.isArray(message.rows) ? message.rows.length : 0,
            client_response_ms: Number(responseMs.toFixed(2)),
            server_query_ms: Number.isFinite(serverMs) ? Number(serverMs.toFixed(3)) : null,
            dom_update_ms: Number(domUpdateMs.toFixed(2)),
            end_to_end_ms: Number(totalMs.toFixed(2)),
            response_payload_bytes: payloadBytes,
        });
    }

    function connect() {
        clearTimeout(reconnectTimer);
        socket = new WebSocket(window.WS_URL || 'ws://127.0.0.1:3001');
        socket.addEventListener('open', () => {
            dot.classList.add('connected');
            connectionText.textContent = 'WebSocket connected';
            sendSearch(input.value.trim());
        });
        socket.addEventListener('close', () => {
            dot.classList.remove('connected');
            connectionText.textContent = 'Disconnected — reconnecting';
            reconnectTimer = setTimeout(connect, 1500);
        });
        socket.addEventListener('error', () => socket.close());
        socket.addEventListener('message', (event) => {
            const messageReceivedAt = performance.now();
            const raw = typeof event.data === 'string' ? event.data : '';
            let message;
            try { message = JSON.parse(raw); } catch { return; }

            if (message.type === 'results') {
                if (message.requestId !== latestRequestId) return;
                const sentAt = searchStarts.get(message.requestId);
                searchStarts.delete(message.requestId);
                if (typeof sentAt !== 'number') return;
                const responseReceivedAt = messageReceivedAt;
                renderRows(message.rows || [], message.q || '');
                recordSearchMetrics(message, raw, message.requestId, sentAt, responseReceivedAt);
                // Keep the map bounded if a connection closes before a reply arrives.
                searchStarts.clear();
            } else if (message.type === 'new_product') {
                showLiveProduct(message.product, message.createdAtMs);
                if (experimentActive) {
                    messageCount += 1;
                    receivedBytes += new Blob([raw]).size;
                    updateMetrics();
                }
            } else if (message.type === 'error') {
                errorBox.textContent = message.message;
                errorBox.classList.remove('hidden');
                loading.classList.add('hidden');
            }
        });
    }

    function sendSearch(q) {
        if (!socket || socket.readyState !== WebSocket.OPEN) return;
        latestRequestId = ++requestSequence;
        searchStarts.clear();
        const sentAt = performance.now();
        searchStarts.set(latestRequestId, sentAt);
        performance.mark(`ws-search-${latestRequestId}-sent`);
        loading.classList.remove('hidden');
        errorBox.classList.add('hidden');
        socket.send(JSON.stringify({ type: 'search', q, requestId: latestRequestId }));
    }

    function showLiveProduct(product, createdAtMs) {
        if (!product) return;
        liveCount += 1;
        byId('liveCount').textContent = liveCount;
        const latency = Math.max(0, performance.timeOrigin + performance.now() - Number(createdAtMs || Date.now()));
        byId('lastLatency').textContent = `${latency.toFixed(1)} ms`;
        if (experimentActive) {
            latencyTotal += latency;
            latencySamples += 1;
            updateMetrics();
        }
        const list = byId('liveList');
        if (list.querySelector('.empty')) list.replaceChildren();
        const item = document.createElement('li');
        item.textContent = `#${product.id} ${product.name} — ${formatPrice(product.price)} (${latency.toFixed(1)} ms)`;
        list.prepend(item);
        while (list.children.length > 10) list.lastElementChild.remove();
    }

    function updateMetrics() {
        byId('wsMessages').textContent = messageCount;
        byId('wsBytes').textContent = formatBytes(receivedBytes);
        byId('avgLatency').textContent = latencySamples ? `${(latencyTotal / latencySamples).toFixed(1)} ms` : '—';
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearTimeout(debounceTimer);
        sendSearch(input.value.trim());
    });

    input.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => sendSearch(input.value.trim()), 300);
    });

    byId('startExperiment').addEventListener('click', async () => {
        if (experimentActive || startingExperiment) return;
        startingExperiment = true;
        byId('startExperiment').disabled = true;
        byId('experimentStatus').textContent = 'Starting the Experiment 3 product producer...';
        try {
            await setNodeExperimentState('start');
            resetCounters();
            experimentActive = true;
            experimentStart = performance.now();
            byId('experimentStatus').textContent = 'Measurement running for 60 seconds. Capture WS frames in DevTools.';
            experimentTimer = setInterval(() => {
                const elapsed = Math.min(60, Math.floor((performance.now() - experimentStart) / 1000));
                byId('elapsed').textContent = `${elapsed}s`;
                if (elapsed >= 60) stopExperiment();
            }, 200);
        } catch (error) {
            byId('experimentStatus').textContent = `Could not start Experiment 3: ${error.message}`;
            byId('startExperiment').disabled = false;
        } finally {
            startingExperiment = false;
        }
    });

    async function stopExperiment(showCompleteMessage = true) {
        if (!experimentActive) return;
        experimentActive = false;
        clearInterval(experimentTimer);
        experimentTimer = null;
        byId('elapsed').textContent = '60s';
        byId('startExperiment').disabled = false;
        try {
            await setNodeExperimentState('stop');
            if (showCompleteMessage) {
                byId('experimentStatus').textContent = 'Measurement complete. Save DevTools evidence and record the counters.';
            }
        } catch (error) {
            byId('experimentStatus').textContent = `Measurement complete, but the Node producer could not be stopped: ${error.message}`;
        }
    }

    function resetCounters() {
        messageCount = receivedBytes = latencyTotal = latencySamples = 0;
        byId('elapsed').textContent = '0s';
        updateMetrics();
    }

    byId('resetExperiment').addEventListener('click', async () => {
        if (experimentActive) await stopExperiment(false);
        resetCounters();
        byId('experimentStatus').textContent = 'Counters reset. Start a new 60-second measurement when ready.';
    });

    connect();
})();
