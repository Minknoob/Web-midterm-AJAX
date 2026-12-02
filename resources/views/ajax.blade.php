@extends('layouts.app')
@section('title', 'AJAX (Fetch)')

@section('content')
    <div class="search-form">
        <input type="search" id="q" placeholder="Search products..." autocomplete="off">
    </div>
    <p id="status" class="status" aria-live="polite"></p>

    <table id="results">
        <thead>
        <tr><th>ID</th><th>Name</th><th>Category</th><th>Price</th><th>Description</th></tr>
        </thead>
        <tbody id="tbody"></tbody>
    </table>
@endsection

@push('scripts')
    <script src="/js/ajax-search.js"></script>
@endpush
