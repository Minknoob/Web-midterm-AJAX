require("dotenv").config();
const mysql = require("mysql2/promise");

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || ""
  });

  const db = process.env.DB_NAME || "ajax_demo";
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${db}\``);
  await connection.query(`USE \`${db}\``);
  await connection.query(`
    CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      category VARCHAR(100) NOT NULL,
      price DECIMAL(12,2) NOT NULL DEFAULT 0,
      description TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_products_name (name)
    )
  `);

  const [rows] = await connection.query("SELECT COUNT(*) AS total FROM products");
  if (rows[0].total >= 10000) {
    console.log(`Already has ${rows[0].total} rows. Seed skipped.`);
    await connection.end();
    return;
  }

  const names = ["Laptop", "Laptop Pro", "Gaming Mouse", "Keyboard", "Monitor", "USB Hub", "Headphones", "Webcam", "SSD", "Laptop Stand"];
  const categories = ["Computer", "Accessories", "Audio", "Office"];
  const batchSize = 1000;

  for (let start = 0; start < 10000; start += batchSize) {
    const values = [];
    for (let i = start; i < Math.min(start + batchSize, 10000); i++) {
      const name = names[Math.floor(Math.random() * names.length)] + " " + (i + 1);
      const category = categories[Math.floor(Math.random() * categories.length)];
      const price = Math.floor(Math.random() * 1000 + 100) * 1000;
      values.push([name, category, price, `Demo product ${i + 1}`]);
    }
    await connection.query(
      "INSERT INTO products (name, category, price, description) VALUES ?",
      [values]
    );
    console.log(`Inserted ${Math.min(start + batchSize, 10000)} / 10000`);
  }

  await connection.end();
  console.log("Seed completed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
