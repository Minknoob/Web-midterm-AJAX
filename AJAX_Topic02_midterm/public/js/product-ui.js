// Shared, safe product-card renderer used by the Fetch and WebSocket pages.
(() => {
    const icons = [
        { match: /laptop|computer/, icon: '💻', kind: 'computing' },
        { match: /headphone|earbud|audio/, icon: '🎧', kind: 'audio' },
        { match: /phone/, icon: '📱', kind: 'mobile' },
        { match: /tablet/, icon: '▯', kind: 'mobile' },
        { match: /monitor/, icon: '🖥️', kind: 'computing' },
        { match: /keyboard/, icon: '⌨️', kind: 'accessory' },
        { match: /mouse/, icon: '🖱️', kind: 'accessory' },
        { match: /camera/, icon: '📷', kind: 'photo' },
        { match: /watch/, icon: '⌚', kind: 'wearable' },
        { match: /speaker/, icon: '🔊', kind: 'audio' },
    ];

    function productArt(product) {
        const text = `${product.name || ''} ${product.category || ''}`.toLowerCase();
        return icons.find((item) => item.match.test(text)) || { icon: '📦', kind: 'general' };
    }

    function makeCard(product) {
        const card = document.createElement('article');
        card.className = 'product-card';

        const artInfo = productArt(product);
        const art = document.createElement('div');
        art.className = `product-art ${artInfo.kind}`;
        art.setAttribute('aria-hidden', 'true');
        const symbol = document.createElement('span');
        symbol.textContent = artInfo.icon;
        art.appendChild(symbol);

        const info = document.createElement('div');
        info.className = 'product-info';

        const category = document.createElement('span');
        category.className = 'category-pill';
        category.textContent = product.category || 'Other';

        const title = document.createElement('h3');
        title.textContent = product.name || 'Unnamed product';

        const description = document.createElement('p');
        description.className = 'product-description';
        description.textContent = product.description || 'No description available.';

        const price = document.createElement('div');
        price.className = 'product-price';
        const amount = Number(product.price || 0);
        price.textContent = `$${Number.isFinite(amount) ? Math.round(amount).toLocaleString('en-US') : '0'}`;

        info.append(category, title, description, price);
        card.append(art, info);
        return card;
    }

    function render(rows, container, countElement, query = '') {
        const fragment = document.createDocumentFragment();
        const products = Array.isArray(rows) ? rows : [];

        if (products.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'empty-state';
            const icon = document.createElement('span');
            icon.className = 'empty-icon';
            icon.textContent = '⌕';
            const title = document.createElement('strong');
            title.textContent = 'No products found';
            const hint = document.createElement('span');
            hint.textContent = query ? 'Try another keyword to find what you need.' : 'No products are available right now.';
            empty.append(icon, title, hint);
            fragment.appendChild(empty);
        } else {
            products.forEach((product) => fragment.appendChild(makeCard(product)));
        }

        container.replaceChildren(fragment);
        if (countElement) {
            countElement.textContent = query
                ? `Showing ${products.length} products for “${query}”`
                : `Showing ${products.length} products`;
        }
    }

    window.ProductUI = { render };
})();
