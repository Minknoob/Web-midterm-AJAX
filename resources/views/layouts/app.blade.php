<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title') – Product Search</title>
    <link rel="icon" href="data:,">
    <link rel="stylesheet" href="/css/app.css">
</head>
<body>
<main class="container">
    <h1>Product Search – @yield('title')</h1>
    <nav class="method-nav" aria-label="Search methods">
        <a href="/reload" class="{{ request()->is('reload') ? 'active' : '' }}">Method 1: Full-Page Reload</a>
        <a href="/ajax" class="{{ request()->is('ajax') ? 'active' : '' }}">Method 2: AJAX (Fetch)</a>
    </nav>
    @yield('content')
</main>
@stack('scripts')
</body>
</html>
