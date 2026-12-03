// Method 2: AJAX with the Fetch API. Plain JavaScript, no framework.
(() => {
  const DEBOUNCE_MS = 300;
  const input = document.getElementById('q');
  const form = document.getElementById('ajaxSearchForm');
  const grid = document.getElementById('productGrid');
  const countEl = document.getElementById('resultCount');
  const statusEl = document.getElementById('status');

  let timer = null;
  let controller = null;
  let seq = 0;

  function debounce(fn, ms) {
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  async function search(q) {
    if (controller) controller.abort();
    const currentController = new AbortController();
    controller = currentController;
    const id = ++seq;
    const url = '/api/products?q=' + encodeURIComponent(q);

    statusEl.textContent = 'Searching products...';
    statusEl.classList.remove('error');
    grid.classList.add('is-loading');

    try {
      // Experiment 2: the timer starts after the 300 ms debounce delay.
      performance.mark('start-' + id);
      const res = await fetch(url, { signal: currentController.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const text = await res.text();

      // DOM update time = response fully received -> JSON parsed -> cards rendered.
      performance.mark('recv-' + id);
      const data = JSON.parse(text);
      window.ProductUI.render(data.rows, grid, countEl, q);
      performance.mark('done-' + id);
      const dom = performance.measure('dom-' + id, 'recv-' + id, 'done-' + id);
      const total = performance.measure('total-' + id, 'start-' + id, 'done-' + id);

      setTimeout(() => {
        const t = performance.getEntriesByType('resource').filter((entry) => {
          const resourceUrl = new URL(entry.name, location.origin);
          return resourceUrl.pathname + resourceUrl.search === url;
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
        performance.clearResourceTimings();
        performance.clearMarks('start-' + id);
        performance.clearMarks('recv-' + id);
        performance.clearMarks('done-' + id);
        performance.clearMeasures('dom-' + id);
        performance.clearMeasures('total-' + id);
      }, 0);

      statusEl.textContent = '';
    } catch (err) {
      if (err.name === 'AbortError') return;
      statusEl.textContent = 'Failed to load data. Please try again.';
      statusEl.classList.add('error');
    } finally {
      grid.classList.remove('is-loading');
      if (controller === currentController) controller = null;
    }
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearTimeout(timer);
    search(input.value.trim());
  });

  input.addEventListener('input', debounce(() => search(input.value.trim()), DEBOUNCE_MS));
  search('');
})();
