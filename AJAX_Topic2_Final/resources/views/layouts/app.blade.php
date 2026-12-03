<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#ffffff">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title') – Product Finder</title>
    <link rel="icon" href="data:,">
    <link rel="stylesheet" href="/css/app.css">
</head>
<body>
<main class="container">
    <header class="topbar">
        <a class="brand" href="/reload" aria-label="Product Finder home">
            <span class="brand-icon" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M16 22V17C16 8.716 22.716 2 31 2C39.284 2 46 8.716 46 17V22" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>
                    <path d="M8 20H54L59 56C59.5 59.8 56.6 63 52.8 63H11.2C7.4 63 4.5 59.8 5 56L8 20Z" fill="currentColor"/>
                    <circle cx="21" cy="34" r="3" fill="white"/>
                    <circle cx="41" cy="34" r="3" fill="white"/>
                </svg>
            </span>
            <span class="brand-copy">
                <span class="brand-name">Product Finder</span>
                <span class="brand-tagline">Search. Compare. Explore.</span>
            </span>
        </a>
    </header>

    @yield('search')

    <nav class="method-nav" aria-label="Search methods">
        <a href="/reload" class="{{ request()->is('reload') ? 'active' : '' }}">
            <span class="nav-icon" aria-hidden="true">↻</span><span>Full-Page Reload</span>
        </a>
        <a href="/ajax" class="{{ request()->is('ajax') ? 'active' : '' }}">
            <span class="nav-icon bolt" aria-hidden="true">ϟ</span><span>AJAX (Fetch)</span>
        </a>
        <a href="/ws" class="{{ request()->is('ws') ? 'active' : '' }}">
            <span class="nav-icon" aria-hidden="true">◉</span><span>WebSocket</span>
            @if (request()->is('ws'))
                <span class="nav-live"><i id="connectionDot" class="dot"></i><span id="connectionText">Connecting...</span></span>
            @endif
        </a>
    </nav>

    @yield('content')

    <footer>AJAX Topic 2 · Full-Page Reload, Fetch and WebSocket</footer>
</main>
<script src="/js/product-ui.js"></script>
@stack('scripts')
</body>
</html>
