@extends('layouts.app')
@section('title', 'WebSocket')

@section('search')
    <form class="search-form" id="wsSearchForm" role="search">
        <label class="search-input-wrap" for="searchInput">
            <span class="search-icon" aria-hidden="true">⌕</span>
            <input id="searchInput" type="search" placeholder="Search products..." autocomplete="off">
        </label>
        <button type="submit" class="search-button"><span aria-hidden="true">⌕</span> Search</button>
    </form>
@endsection

@section('content')
<section class="results-section">
    <div class="results-heading">
        <div class="heading-copy">
            <span class="heading-accent"></span>
            <div><h2>Search Results</h2><p id="resultCount" aria-live="polite">Connecting to search server...</p></div>
        </div>
        <span class="result-method">Persistent connection</span>
    </div>
    <p id="resultInfo" class="status" aria-live="polite">Waiting for WebSocket connection...</p>
    <p id="loading" class="loading-state hidden">Searching products...</p>
    <p id="error" class="error hidden" role="alert"></p>
    <div class="product-grid" id="productGrid"><div class="loading-state">Connecting...</div></div>
</section>

<section class="panel dashboard-panel">
    <div class="section-heading">
        <div><h2>WebSocket search benchmark</h2><p>Measured from request send to response receipt, followed by the browser DOM render.</p></div>
        <span class="tag">SEARCH METRICS</span>
    </div>
    <div class="metrics ws-search-metrics">
        <div class="metric-card"><span>Client response time</span><strong id="searchResponseTime">—</strong></div>
        <div class="metric-card"><span>Server query time</span><strong id="searchServerTime">—</strong></div>
        <div class="metric-card"><span>DOM update time</span><strong id="searchDomTime">—</strong></div>
        <div class="metric-card"><span>End-to-end time</span><strong id="searchTotalTime">—</strong></div>
        <div class="metric-card"><span>Response payload size</span><strong id="searchPayloadBytes">—</strong></div>
    </div>
    <p class="hint">WebSocket does not have a per-search HTTP TTFB. Use client response time (send → receive) and server query time for this comparison; console.table and Performance marks are also recorded for each completed search.</p>
</section>

<section class="panel dashboard-panel">
    <div class="section-heading">
        <div><h2>Real-time product updates</h2><p>Node.js inserts one product every 5 seconds only while Experiment 3 is running.</p></div>
        <span class="tag live">LIVE PUSH</span>
    </div>
    <div class="metric-row">
        <div><span class="metric-label">Received products</span><strong id="liveCount">0</strong></div>
        <div><span class="metric-label">Latest push latency</span><strong id="lastLatency">—</strong></div>
    </div>
    <ul id="liveList" class="live-list"><li class="empty">Waiting for new products...</li></ul>
</section>

<section class="panel dashboard-panel">
    <div class="section-heading">
        <div><h2>60-second measurement · Experiment 3</h2><p>Start the measurement to enable server inserts, then inspect Network → WS → Messages in DevTools.</p></div>
        <span class="tag">EXPERIMENT</span>
    </div>
    <div class="metrics">
        <div class="metric-card"><span>Elapsed</span><strong id="elapsed">0s</strong></div>
        <div class="metric-card"><span>Push messages</span><strong id="wsMessages">0</strong></div>
        <div class="metric-card"><span>Received bytes</span><strong id="wsBytes">0 B</strong></div>
        <div class="metric-card"><span>Average push latency</span><strong id="avgLatency">—</strong></div>
    </div>
    <div class="actions"><button id="startExperiment" type="button">Start 60-second experiment</button><button id="resetExperiment" class="secondary" type="button">Reset counters</button></div>
    <p id="experimentStatus" class="hint" aria-live="polite">Auto-insert is disabled until Experiment 3 starts. Counters are collected only while the experiment is running.</p>
</section>
@endsection

@push('scripts')
<script>window.WS_URL = @json(env('WS_URL', 'ws://127.0.0.1:3001'));</script>
<script src="/js/ws-client.js"></script>
@endpush
