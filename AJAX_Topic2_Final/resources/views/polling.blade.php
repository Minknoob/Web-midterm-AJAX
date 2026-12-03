@extends('layouts.app')
@section('title', 'Short Polling')
@section('content')
<section class="panel">
    <div class="section-heading">
        <div>
            <h2>Short polling real-time comparison</h2>
            <p>The browser requests Laravel every 2 seconds for products with an ID greater than the last received ID.</p>
        </div>
        <span class="tag">HTTP POLLING</span>
    </div>
    <div class="metrics">
        <div class="metric-card"><span>Elapsed</span><strong id="elapsed">0s</strong></div>
        <div class="metric-card"><span>HTTP requests</span><strong id="pollRequests">0</strong></div>
        <div class="metric-card"><span>Response bytes</span><strong id="pollBytes">0 B</strong></div>
        <div class="metric-card"><span>New products</span><strong id="pollItems">0</strong></div>
        <div class="metric-card"><span>Average detection latency</span><strong id="avgLatency">—</strong></div>
    </div>
    <div class="actions">
        <button id="startExperiment" type="button">Start 60-second experiment</button>
        <button id="resetExperiment" class="secondary" type="button">Reset counters</button>
    </div>
    <p id="experimentStatus" class="hint" aria-live="polite">Polling interval: 2 seconds. Counters are collected only while the experiment is running.</p>
</section>
<section class="panel">
    <div class="section-heading">
        <div>
            <h2>Received products</h2>
            <p id="lastUpdate">Waiting for the first new product...</p>
        </div>
        <span class="tag live">LIVE FEED</span>
    </div>
    <ul id="pollList" class="live-list"><li class="empty">Waiting for new products...</li></ul>
</section>
@endsection

@push('scripts')
<script src="/js/polling-client.js"></script>
@endpush
