(() => {
    const INTERVAL_MS = 2000;
    const EXPERIMENT_MS = 60000;
    let sinceId = 0;
    let inFlight = false;
    let pollTimer = null;
    let experimentActive = false;
    let experimentStart = 0;
    let experimentTimer = null;
    let requests = 0;
    let bytes = 0;
    let items = 0;
    let latencyTotal = 0;
    let latencySamples = 0;
    let initialized = false;
    let startingExperiment = false;

    const byId = (id) => document.getElementById(id);
    const formatBytes = (n) => n < 1024 ? `${n} B` : `${(n / 1024).toFixed(2)} KB`;
    const formatPrice = (value) => {
        const amount = Number(value || 0);
        return `$${Number.isFinite(amount) ? Math.round(amount).toLocaleString('en-US') : '0'}`;
    };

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

    async function poll() {
        if (inFlight) return;
        inFlight = true;
        try {
            const url = initialized ? `/api/products/latest?since_id=${sinceId}` : '/api/products/latest';
            const response = await fetch(url, { cache: 'no-store' });
            const body = await response.text();
            if (experimentActive) {
                requests += 1;
                bytes += new Blob([body]).size;
                updateMetrics();
            }
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const payload = JSON.parse(body);
            if (!initialized && Number.isFinite(Number(payload.last_id))) {
                sinceId = Number(payload.last_id);
                initialized = true;
            }
            const rows = Array.isArray(payload.rows) ? payload.rows : [];
            rows.forEach((product) => {
                sinceId = Math.max(sinceId, Number(product.id));
                items += 1;
                showProduct(product);
            });
            if (experimentActive) updateMetrics();
        } catch (error) {
            byId('experimentStatus').textContent = `Polling error: ${error.message}. Retrying on next interval.`;
        } finally {
            inFlight = false;
        }
    }

    function showProduct(product) {
        const list = byId('pollList');
        if (list.querySelector('.empty')) list.replaceChildren();
        const item = document.createElement('li');
        const createdAt = Number(product.created_at_ms);
        const latency = Number.isFinite(createdAt) ? Math.max(0, Date.now() - createdAt) : null;
        if (experimentActive && latency !== null) {
            latencyTotal += latency;
            latencySamples += 1;
        }
        item.textContent = `#${product.id} ${product.name} — ${formatPrice(product.price)}${latency === null ? '' : ` (${latency} ms approx.)`}`;
        list.prepend(item);
        while (list.children.length > 10) list.lastElementChild.remove();
        byId('lastUpdate').textContent = `Latest product received at ${new Date().toLocaleTimeString()}`;
    }

    function updateMetrics() {
        byId('pollRequests').textContent = requests;
        byId('pollBytes').textContent = formatBytes(bytes);
        byId('pollItems').textContent = items;
        byId('avgLatency').textContent = latencySamples ? `${(latencyTotal / latencySamples).toFixed(0)} ms approx.` : '—';
    }

    function resetCounters() {
        requests = bytes = items = latencyTotal = latencySamples = 0;
        byId('elapsed').textContent = '0s';
        updateMetrics();
    }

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
                byId('experimentStatus').textContent = 'Measurement complete. Save Network evidence and record the counters.';
            }
        } catch (error) {
            byId('experimentStatus').textContent = `Measurement complete, but the Node producer could not be stopped: ${error.message}`;
        }
    }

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
            byId('experimentStatus').textContent = 'Measurement running for 60 seconds. Keep Network tab recording.';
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

    byId('resetExperiment').addEventListener('click', async () => {
        if (experimentActive) await stopExperiment(false);
        resetCounters();
        byId('experimentStatus').textContent = 'Counters reset. Start a new 60-second measurement when ready.';
    });

    // Polling remains active outside the measurement so the page is ready to detect new rows.
    async function loop() {
        await poll();
        pollTimer = setTimeout(loop, INTERVAL_MS);
    }
    loop();
    window.addEventListener('beforeunload', () => {
        clearTimeout(pollTimer);
        clearInterval(experimentTimer);
    });
})();
