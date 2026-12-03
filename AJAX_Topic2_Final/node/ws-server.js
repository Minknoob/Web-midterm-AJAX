require('dotenv').config();

const http = require('http');
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const { WebSocketServer, WebSocket } = require('ws');

const PORT = Number(process.env.WS_PORT || 3001);
const CONTROL_TOKEN = process.env.WS_CONTROL_TOKEN || '';
const INSERT_INTERVAL_MS = 5000;
const MAX_EXPERIMENT_MS = 65000;
const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USERNAME || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_DATABASE || 'product_search',
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
});

const SEARCH_LIMIT = 20;
const MAX_QUERY_LENGTH = 100;
let insertTimer = null;
let maxExperimentTimer = null;
let experimentRunning = false;

function normalizeQuery(value) {
    return typeof value === 'string' ? Array.from(value.trim()).slice(0, MAX_QUERY_LENGTH).join('') : '';
}

function escapeLike(value) {
    return value.replace(/[\\%_]/g, '\\$&');
}

function isAuthorized(req) {
    const authorization = req.headers.authorization || '';
    const presentedToken = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
    if (!CONTROL_TOKEN || !presentedToken) return false;
    const expected = Buffer.from(CONTROL_TOKEN);
    const presented = Buffer.from(presentedToken);
    return expected.length === presented.length && crypto.timingSafeEqual(expected, presented);
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(payload));
}

function startExperiment() {
    if (!experimentRunning) {
        experimentRunning = true;
        insertTimer = setInterval(insertAndBroadcastProduct, INSERT_INTERVAL_MS);
        maxExperimentTimer = setTimeout(() => {
            console.warn('Experiment 3 reached its server-side time limit; stopping auto-insert.');
            stopExperiment();
        }, MAX_EXPERIMENT_MS);
        console.log('Experiment 3 started: auto-insert enabled (one product every 5 seconds).');
    }
    return { ok: true, running: true, insertIntervalMs: INSERT_INTERVAL_MS, maxDurationMs: MAX_EXPERIMENT_MS };
}

function stopExperiment() {
    if (insertTimer) clearInterval(insertTimer);
    if (maxExperimentTimer) clearTimeout(maxExperimentTimer);
    insertTimer = null;
    maxExperimentTimer = null;
    experimentRunning = false;
    console.log('Experiment 3 stopped: auto-insert disabled.');
    return { ok: true, running: false };
}

const httpServer = http.createServer((req, res) => {
    let pathname = '';
    try {
        pathname = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`).pathname;
    } catch {
        sendJson(res, 400, { ok: false, message: 'Invalid request URL.' });
        return;
    }

    if (req.method !== 'POST' || !['/experiment/start', '/experiment/stop'].includes(pathname)) {
        sendJson(res, 404, { ok: false, message: 'Not found.' });
        return;
    }
    if (!isAuthorized(req)) {
        sendJson(res, 403, { ok: false, message: 'Experiment control token is missing or invalid.' });
        return;
    }

    if (pathname === '/experiment/start') {
        sendJson(res, 200, startExperiment());
    } else {
        sendJson(res, 200, stopExperiment());
    }
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (socket) => {
    socket.send(JSON.stringify({ type: 'connected' }));

    socket.on('message', async (raw) => {
        let message;
        try {
            message = JSON.parse(raw.toString());
        } catch {
            socket.send(JSON.stringify({ type: 'error', message: 'Invalid message format.' }));
            return;
        }
        if (!message || message.type !== 'search') return;

        const q = normalizeQuery(message.q);
        try {
            // Same selected fields, LIKE conditions, ordering and LIMIT as Laravel's search().
            let sql = 'SELECT id, name, category, price, description, created_at FROM products';
            const params = [];
            if (q !== '') {
                const like = `%${escapeLike(q)}%`;
                sql += ' WHERE name LIKE ? OR description LIKE ?';
                params.push(like, like);
            }
            sql += ` ORDER BY id ASC LIMIT ${SEARCH_LIMIT}`;

            const queryStartedAt = process.hrtime.bigint();
            const [rows] = await pool.execute(sql, params);
            const serverProcessingMs = Number(process.hrtime.bigint() - queryStartedAt) / 1e6;
            if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({
                    type: 'results',
                    q,
                    rows,
                    requestId: message.requestId ?? null,
                    serverProcessingMs: Number(serverProcessingMs.toFixed(3)),
                }));
            }
        } catch (error) {
            console.error('WebSocket search failed:', error.message);
            if (socket.readyState === WebSocket.OPEN) {
                socket.send(JSON.stringify({ type: 'error', requestId: message.requestId ?? null, message: 'Search failed. Check the database connection.' }));
            }
        }
    });
});

async function insertAndBroadcastProduct() {
    const createdAtMs = Date.now();
    const names = ['Wireless Mouse', 'Laptop Stand', 'USB Hub', 'Mechanical Keyboard', 'Monitor Light', 'Headphones'];
    const categories = ['Accessories', 'Electronics', 'Audio', 'Office'];
    const name = names[Math.floor(Math.random() * names.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const price = Number((100 + Math.random() * 899.99).toFixed(2));
    const description = 'Automatically added demo product';

    try {
        const [result] = await pool.execute(
            'INSERT INTO products (name, category, price, description, created_at) VALUES (?, ?, ?, ?, FROM_UNIXTIME(? / 1000))',
            [name, category, price, description, createdAtMs]
        );
        const product = {
            id: result.insertId,
            name,
            category,
            price: price.toFixed(2),
            description,
            created_at: new Date(createdAtMs).toISOString(),
        };
        const payload = JSON.stringify({ type: 'new_product', product, createdAtMs });
        for (const client of wss.clients) {
            if (client.readyState === WebSocket.OPEN) client.send(payload);
        }
        console.log(`Inserted and broadcast product #${product.id} ($${price.toFixed(2)})`);
    } catch (error) {
        console.error('Auto-insert failed:', error.message);
    }
}

httpServer.listen(PORT, async () => {
    console.log(`WebSocket server listening at ws://127.0.0.1:${PORT}`);
    console.log(`Experiment control HTTP endpoint listening on http://127.0.0.1:${PORT}`);
    try {
        await pool.query('SELECT 1');
        console.log(`MySQL connected: ${process.env.DB_DATABASE || 'product_search'}`);
    } catch (error) {
        console.error('MySQL connection failed:', error.message);
    }
});

function shutdown() {
    stopExperiment();
    for (const client of wss.clients) client.terminate();
    wss.close(() => {
        httpServer.close(async () => {
            await pool.end();
            process.exit(0);
        });
    });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
