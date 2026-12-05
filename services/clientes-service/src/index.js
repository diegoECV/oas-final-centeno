const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3002;
const APP_VERSION = process.env.APP_VERSION || 'v1.0.0';

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  database: process.env.DB_NAME || 'mesacanete',
  user: process.env.DB_USER || 'mesaadmin',
  password: process.env.DB_PASSWORD || 'mesalocal123',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
  connectionTimeoutMillis: 5000,
});

let schemaReady = false;
async function ensureSchema() {
  if (schemaReady) return;
  await pool.query('CREATE SCHEMA IF NOT EXISTS clientes_schema;');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clientes_schema.clientes (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(140) NOT NULL,
      correo VARCHAR(140) NOT NULL,
      telefono VARCHAR(30) NOT NULL DEFAULT '999000111',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM clientes_schema.clientes;');
  if (rows[0].total === 0) {
    await pool.query(`
      INSERT INTO clientes_schema.clientes (nombre, correo, telefono) VALUES
      ('Diego Centeno Vivas', 'diego.centeno@vallegrande.edu.pe', '987654321'),
      ('Lucía Quispe Mendoza', 'lucia.quispe@canete.pe', '912345678');
    `);
  }
  schemaReady = true;
}

(async function bootInit() {
  for (let i = 1; i <= 15; i++) {
    try {
      await ensureSchema();
      console.log('[clientes-service] Esquema clientes_schema listo.');
      return;
    } catch (e) {
      console.error(`[clientes-service] Intento DB ${i}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
})();

app.get(['/health', '/healthz', '/api/clientes/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'clientes-service', version: APP_VERSION });
});

app.get('/api/clientes/ready', async (_req, res) => {
  try {
    await ensureSchema();
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ready', service: 'clientes-service' });
  } catch (err) {
    res.status(503).json({ status: 'not_ready', error: err.message });
  }
});

app.get('/api/clientes', async (_req, res) => {
  try {
    await ensureSchema();
    const result = await pool.query('SELECT * FROM clientes_schema.clientes ORDER BY id ASC');
    res.json({ service: 'clientes-service', version: APP_VERSION, count: result.rows.length, clientes: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/clientes/:id', async (req, res) => {
  try {
    await ensureSchema();
    const result = await pool.query('SELECT * FROM clientes_schema.clientes WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Cliente no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/clientes', async (req, res) => {
  const { nombre, correo, telefono = '999000111' } = req.body || {};
  if (!nombre || !correo) return res.status(400).json({ error: 'nombre y correo son obligatorios' });
  try {
    await ensureSchema();
    const result = await pool.query(
      'INSERT INTO clientes_schema.clientes (nombre, correo, telefono) VALUES ($1,$2,$3) RETURNING *',
      [nombre.trim(), correo.trim(), telefono.trim()]
    );
    res.status(201).json({ cliente: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[clientes-service] ${APP_VERSION} escuchando en puerto ${PORT}`);
});
