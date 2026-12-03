<div class="product-grid" id="productGrid">
    @forelse ($rows as $r)
        @php
            $productText = strtolower($r->name . ' ' . $r->category);
            if (str_contains($productText, 'laptop') || str_contains($productText, 'computer')) {
                $productIcon = '💻'; $productKind = 'computing';
            } elseif (str_contains($productText, 'headphone') || str_contains($productText, 'earbud') || str_contains($productText, 'audio')) {
                $productIcon = '🎧'; $productKind = 'audio';
            } elseif (str_contains($productText, 'phone')) {
                $productIcon = '📱'; $productKind = 'mobile';
            } elseif (str_contains($productText, 'tablet')) {
                $productIcon = '▯'; $productKind = 'mobile';
            } elseif (str_contains($productText, 'monitor')) {
                $productIcon = '🖥️'; $productKind = 'computing';
            } elseif (str_contains($productText, 'keyboard')) {
                $productIcon = '⌨️'; $productKind = 'accessory';
            } elseif (str_contains($productText, 'mouse')) {
                $productIcon = '🖱️'; $productKind = 'accessory';
            } elseif (str_contains($productText, 'camera')) {
                $productIcon = '📷'; $productKind = 'photo';
            } elseif (str_contains($productText, 'watch')) {
                $productIcon = '⌚'; $productKind = 'wearable';
            } elseif (str_contains($productText, 'speaker')) {
                $productIcon = '🔊'; $productKind = 'audio';
            } else {
                $productIcon = '📦'; $productKind = 'general';
            }
        @endphp
        <article class="product-card">
            <div class="product-art {{ $productKind }}" aria-hidden="true"><span>{{ $productIcon }}</span></div>
            <div class="product-info">
                <span class="category-pill">{{ $r->category }}</span>
                <h3>{{ $r->name }}</h3>
                <p class="product-description">{{ $r->description }}</p>
                <div class="product-price">${{ number_format((float) $r->price, 0, '.', ',') }}</div>
            </div>
        </article>
    @empty
        <div class="empty-state"><span class="empty-icon">⌕</span><strong>No products found</strong><span>Try a different search keyword.</span></div>
    @endforelse
</div>
