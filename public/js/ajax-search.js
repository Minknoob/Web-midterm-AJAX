// Method 2: AJAX with the Fetch API. Plain JavaScript, no framework.
(() => {
  const DEBOUNCE_MS = 300;
  const input = document.getElementById('q');
  const tbody = document.getElementById('tbody');
  const statusEl = document.getElementById('status');

  let timer = null;      // id of the pending debounce timeout
  let controller = null; // AbortController of the request currently in flight
  let seq = 0;           // request counter, used to give each performance mark a unique name

  function debounce(fn, ms) {
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  // Render with textContent + DocumentFragment. innerHTML is never used with server data (prevents XSS).
  // The fragment is built off-screen and inserted once, so the browser performs a single reflow.
  function render(rows) {
    const frag = document.createDocumentFragment();
    if (rows.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 5;
      td.textContent = 'No results.';
      tr.appendChild(td);
      frag.appendChild(tr);
    }
    for (const r of rows) {
      const tr = document.createElement('tr');
      for (const v of [r.id, r.name, r.category, Number(r.price).toFixed(2), r.description]) {
        const td = document.createElement('td');
        td.textContent = v;
        tr.appendChild(td);
      }
      frag.appendChild(tr);
    }
    tbody.replaceChildren(frag); // only <tbody> is replaced, so the input keeps focus and scroll position
  }

  async function search(q) {
    if (controller) controller.abort(); // cancel the previous request so a slow, stale response cannot overwrite a newer one
    const currentController = new AbortController();
    controller = currentController;
    const id = ++seq;
    const url = '/api/products?q=' + encodeURIComponent(q);

    statusEl.textContent = 'Loading...';
    statusEl.classList.remove('error');

    try {
      // Experiment 2: the timer starts when fetch() is called, i.e. AFTER the 300 ms debounce delay.
      performance.mark('start-' + id);
      const res = await fetch(url, { signal: currentController.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text(); // wait until the whole body has been received

      // "DOM update time" = response fully received -> JSON parsed -> table rendered.
      performance.mark('recv-' + id);
      const data = JSON.parse(text);
      render(data.rows);
      performance.mark('done-' + id);
      const dom = performance.measure('dom-' + id, 'recv-' + id, 'done-' + id);
      const total = performance.measure('total-' + id, 'start-' + id, 'done-' + id);

      // Resource Timing entries are added asynchronously, so read them one task later.
      setTimeout(() => {
        const t = performance.getEntriesByType('resource').filter(e => {
          const u = new URL(e.name, location.origin);
          return u.pathname + u.search === url;
        }).pop();
        console.table({
          method: 'ajax',
          q,
          rows: data.rows.length,
          ttfb_ms: t ? +(t.responseStart - t.requestStart).toFixed(1) : null,
          dom_update_ms: +dom.duration.toFixed(2),
          total_ms: +total.duration.toFixed(1),
          transfer_bytes: t ? t.transferSize : null,
          body_bytes: t ? t.encodedBodySize : null,
        });
        // Clear only entries for this request id so concurrent requests keep their marks.
        performance.clearResourceTimings();
        performance.clearMarks('start-' + id);
        performance.clearMarks('recv-' + id);
        performance.clearMarks('done-' + id);
        performance.clearMeasures('dom-' + id);
        performance.clearMeasures('total-' + id);
      }, 0);

      statusEl.textContent = '';
    } catch (err) {
      if (err.name === 'AbortError') return; // cancelled on purpose, not an error
      statusEl.textContent = 'Failed to load data. Please try again.';
      statusEl.classList.add('error');
    } finally {
      if (controller === currentController) controller = null;
    }
  }

  input.addEventListener('input', debounce(() => search(input.value.trim()), DEBOUNCE_MS));
  search(''); // load the first 20 rows when the page opens
})();
