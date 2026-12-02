@extends('layouts.app')
@section('title', 'Full-Page Reload')

@section('content')
    {{-- Every click on Search is a new request that reloads the whole page (layout + CSS + form + table). --}}
    <form method="GET" action="/reload" class="search-form">
        <input type="search" name="q" value="{{ $q }}" placeholder="Search products...">
        <button type="submit">Search</button>
    </form>

    <table id="results">
        <thead>
        <tr><th>ID</th><th>Name</th><th>Category</th><th>Price</th><th>Description</th></tr>
        </thead>
        <tbody>
        @forelse ($rows as $r)
            <tr>
                <td>{{ $r->id }}</td>
                <td>{{ $r->name }}</td>
                <td>{{ $r->category }}</td>
                {{-- Same format as the AJAX page (no thousands separator) so both tables look identical. --}}
                <td>{{ number_format($r->price, 2, '.', '') }}</td>
                <td>{{ $r->description }}</td>
            </tr>
        @empty
            <tr><td colspan="5">No results.</td></tr>
        @endforelse
        </tbody>
    </table>
@endsection

@push('scripts')
<script>
    // Experiment 1 measurements, taken from the Navigation Timing API and printed after the page has loaded.
    // All "after_response" values start at responseEnd (HTML fully received), so they are comparable
    // with the AJAX page, which measures from "response fully received" to "render finished".
    window.addEventListener('load', () => {
        // loadEventEnd is still 0 inside the load handler, so wait one task before reading it.
        setTimeout(() => {
            const nav = performance.getEntriesByType('navigation')[0];
            const subresourceBytes = performance.getEntriesByType('resource')
                .reduce((sum, r) => sum + r.transferSize, 0);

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
