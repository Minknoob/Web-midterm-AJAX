require("dotenv").config();
const express = require("express");
const mysql = require("mysql2/promise");
const { WebSocketServer } = require("ws");
const path = require("path");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const WS_PORT = Number(process.env.WS_PORT || 3001);

const pool = mysql.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ajax_demo",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/products/latest", async (req, res) => {
  try {
    const sinceId = Number(req.query.since_id || 0);
    const [rows] = await pool.query(
      "SELECT id, name, category, price, description, created_at FROM products WHERE id > ? ORDER BY id ASC LIMIT 100",
      [sinceId]
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: "Database query failed" });
  }
});

app.listen(PORT, () => {
  console.log(`Demo website and temporary polling API: http://localhost:${PORT}`);
});

const wss = new WebSocketServer({ port: WS_PORT });
wss.on("connection", (socket) => {
  socket.send(JSON.stringify({ type: "connected" }));

  socket.on("message", async (raw) => {
    try {
      const message = JSON.parse(raw.toString());
      if (message.type !== "search") return;

      const q = String(message.q || "").trim();
      const [rows] = await pool.query(
        `SELECT id, name, category, price, description, created_at
         FROM products
         WHERE name LIKE ? OR description LIKE ?
         ORDER BY id DESC LIMIT 20`,
        [`%${q}%`, `%${q}%`]
      );

      socket.send(JSON.stringify({
        type: "results",
        q,
        rows,
        sentAt: message.sentAt
      }));
    } catch (error) {
      socket.send(JSON.stringify({ type: "error", message: "Search failed" }));
    }
  });
});

console.log(`WebSocket server: ws://localhost:${WS_PORT}`);

async function addRandomProduct() {
  try {
    const names = ["Wireless Mouse", "Laptop Stand", "USB Hub", "Mechanical Keyboard", "Monitor Light", "Headphones"];
    const categories = ["Accessories", "Computer", "Audio", "Office"];
    const name = names[Math.floor(Math.random() * names.length)];
    const category = categories[Math.floor(Math.random() * categories.length)];
    const price = Math.floor(Math.random() * 900 + 100) * 1000;
    const description = "Automatically added demo product";

    const [result] = await pool.execute(
      "INSERT INTO products (name, category, price, description, created_at) VALUES (?, ?, ?, ?, NOW())",
      [name, category, price, description]
    );

    const product = {
      id: result.insertId,
      name,
      category,
      price,
      description,
      created_at: new Date().toISOString()
    };

    const data = JSON.stringify({ type: "new_product", product, createdAt: Date.now() });
    for (const client of wss.clients) {
      if (client.readyState === 1) client.send(data);
    }
    console.log(`Inserted and broadcast product #${product.id}`);
  } catch (error) {
    console.error("Auto-insert failed:", error.message);
  }
}

setInterval(addRandomProduct, 5000);
