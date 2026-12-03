@extends('layouts.app')
@section('title', 'Full-Page Reload')

@section('search')
    <form method="GET" action="/reload" class="search-form">
        <label class="search-input-wrap" for="q">
            <span class="search-icon" aria-hidden="true">⌕</span>
            <input id="q" type="search" name="q" value="{{ $q }}" placeholder="Search products..." autocomplete="off">
        </label>
        <button type="submit" class="search-button"><span aria-hidden="true">⌕</span> Search</button>
    </form>
@endsection

@section('content')
    <section class="results-section">
        <div class="results-heading">
            <div class="heading-copy">
                <span class="heading-accent"></span>
                <div><h2>Search Results</h2><p>Showing {{ $rows->count() }} products</p></div>
            </div>
            <span class="result-method">Full-page request</span>
        </div>
        @include('partials.product-grid', ['rows' => $rows])
    </section>
@endsection

@push('scripts')
<script>
    // Experiment 1 measurements, taken from the Navigation Timing API and printed after the page has loaded.
    window.addEventListener('load', () => {
        setTimeout(() => {
            const nav = performance.getEntriesByType('navigation')[0];
            const subresourceBytes = performance.getEntriesByType('resource').reduce((sum, r) => sum + r.transferSize, 0);
            console.table({
                method: 'reload',
                q: new URLSearchParams(location.search).get('q') ?? '',
                ttfb_ms: +(nav.responseStart - nav.requestStart).toFixed(1),
                dcl_after_response_ms: +(nav.domContentLoadedEventEnd - nav.responseEnd).toFixed(1),
                load_after_response_ms: +(nav.loadEventEnd - nav.responseEnd).toFixed(1),
                total_load_ms: +nav.loadEventEnd.toFixed(1),
                transfer_bytes_html: nav.transferSize,
                transfer_bytes_total: nav.transferSize + subresourceBytes,
            });
        }, 0);
    });
</script>
@endpush
