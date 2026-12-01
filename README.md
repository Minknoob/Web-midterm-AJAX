# Member B — AJAX Topic 2 (Independent Demo)

## Included
- Dark, responsive product search UI
- WebSocket search using Node.js + `ws`
- Auto reconnect after WebSocket disconnect
- Debounced search (300 ms)
- Broadcast a randomly inserted product every 5 seconds
- Polling API every 2 seconds
- 60-second counter panel for experiment support

## Requirements
- Node.js (LTS)
- XAMPP MySQL running
- MySQL database access (default XAMPP: `root`, blank password)

## Setup
1. Start MySQL from XAMPP Control Panel.
2. Copy `.env.example` to `.env` and adjust credentials if necessary.
3. Open terminal in this folder:
   ```bash
   npm install
   npm run seed
   npm start
   ```
4. Open `http://localhost:3000`.

The seed script creates the `ajax_demo` database and a `products` table, then adds 10,000 rows if fewer than 10,000 rows already exist.

## Servers
- Web page + temporary polling API: `http://localhost:3000`
- WebSocket: `ws://localhost:3001`

## Note for integration
The polling endpoint in this independent package is a temporary Node implementation of the planned Laravel route:
`GET /api/products/latest?since_id=`.
When Member A's Laravel app is available, the endpoint should be moved to Laravel and the frontend polling URL adjusted. The WebSocket server remains independent and connects directly to MySQL.

## Experiment protocol
- Use the same computer and Chrome.
- Close unrelated tabs.
- DevTools > Network > Disable cache.
- Run for 60 seconds.
- Record actual request counts, transfer size and latency.
- Repeat at least 3 times (the group protocol specifies 10 measurements for search tests; use the agreed protocol for the final comparison).
- Do not use the client-side byte counter as the final Network measurement. Verify actual transfer/frame sizes in DevTools.
- Chrome DevTools throttling may not reliably apply to WebSocket traffic; record this as a limitation.

## Database schema
`products`: id, name, category, price, description, created_at.

## Security note
This is a local coursework demo. Before public deployment, add validation, authentication, rate limiting and stricter origin handling.
