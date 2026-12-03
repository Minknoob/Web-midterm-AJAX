@extends('layouts.app')
@section('title', 'AJAX (Fetch)')

@section('search')
    <form class="search-form" id="ajaxSearchForm" role="search">
        <label class="search-input-wrap" for="q">
            <span class="search-icon" aria-hidden="true">⌕</span>
            <input type="search" id="q" placeholder="Search products..." autocomplete="off">
        </label>
        <button type="submit" class="search-button"><span aria-hidden="true">⌕</span> Search</button>
    </form>
@endsection

@section('content')
    <section class="results-section">
        <div class="results-heading">
            <div class="heading-copy">
                <span class="heading-accent"></span>
                <div><h2>Search Results</h2><p id="resultCount" aria-live="polite">Loading products...</p></div>
            </div>
            <span class="result-method">Fetch API · 300 ms debounce</span>
        </div>
        <p id="status" class="status" aria-live="polite"></p>
        <div class="product-grid" id="productGrid"><div class="loading-state">Loading products...</div></div>
    </section>
@endsection

@push('scripts')
<script src="/js/ajax-search.js"></script>
@endpush
