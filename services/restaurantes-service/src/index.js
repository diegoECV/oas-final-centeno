const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3001;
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
  await pool.query('CREATE SCHEMA IF NOT EXISTS restaurantes_schema;');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS restaurantes_schema.restaurantes (
      id SERIAL PRIMARY KEY,
      nombre VARCHAR(140) NOT NULL,
      distrito VARCHAR(80) NOT NULL,
      especialidad VARCHAR(100) NOT NULL,
      mesas_disponibles INTEGER NOT NULL DEFAULT 10,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const { rows } = await pool.query('SELECT COUNT(*)::int AS total FROM restaurantes_schema.restaurantes;');
  if (rows[0].total === 0) {
    await pool.query(`
      INSERT INTO restaurantes_schema.restaurantes (nombre, distrito, especialidad, mesas_disponibles) VALUES
      ('El Piloto de San Vicente', 'San Vicente', 'Comida Criolla y Carapulcra', 12),
      ('La Cabaña del Río', 'Lunahuaná', 'Camarones y Parrillas', 15),
      ('Brisa Marina', 'Cerro Azul', 'Ceviches y Mariscos', 10),
      ('Rincón de Imperial', 'Imperial', 'Chicharrones y Sopa Seca', 8);
    `);
  }
  schemaReady = true;
}

(async function bootInit() {
  for (let i = 1; i <= 15; i++) {
    try {
      await ensureSchema();
      console.log('[restaurantes-service] Esquema restaurantes_schema listo.');
      return;
    } catch (e) {
      console.error(`[restaurantes-service] Intento DB ${i}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
})();

app.get(['/health', '/healthz', '/api/restaurantes/health'], (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'restaurantes-service', version: APP_VERSION });
});

app.get('/api/restaurantes/ready', async (_req, res) => {
  try {
    await ensureSchema();
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ready', service: 'restaurantes-service' });
  } catch (err) {
    res.status(503).json({ status: 'not_ready', error: err.message });
  }
});

app.get('/api/restaurantes', async (req, res) => {
  try {
    await ensureSchema();
    const { distrito } = req.query;
    const result = distrito
      ? await pool.query(
          'SELECT * FROM restaurantes_schema.restaurantes WHERE LOWER(distrito) = LOWER($1) ORDER BY id ASC',
          [distrito]
        )
      : await pool.query('SELECT * FROM restaurantes_schema.restaurantes ORDER BY id ASC');
    res.json({ service: 'restaurantes-service', version: APP_VERSION, count: result.rows.length, restaurantes: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/restaurantes/:id', async (req, res) => {
  try {
    await ensureSchema();
    const result = await pool.query('SELECT * FROM restaurantes_schema.restaurantes WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Restaurante no encontrado' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/restaurantes', async (req, res) => {
  const { nombre, distrito, especialidad = 'Criolla', mesas_disponibles = 10 } = req.body || {};
  if (!nombre || !distrito) return res.status(400).json({ error: 'nombre y distrito son obligatorios' });
  try {
    await ensureSchema();
    const result = await pool.query(
      'INSERT INTO restaurantes_schema.restaurantes (nombre, distrito, especialidad, mesas_disponibles) VALUES ($1,$2,$3,$4) RETURNING *',
      [nombre.trim(), distrito.trim(), especialidad.trim(), parseInt(mesas_disponibles, 10) || 10]
    );
    res.status(201).json({ restaurante: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint invocado por reservas-service vía Kubernetes Service para reservar o liberar mesas
app.patch('/api/restaurantes/:id/mesas', async (req, res) => {
  const delta = parseInt((req.body && req.body.delta) ?? -1, 10);
  try {
    await ensureSchema();
    const result = await pool.query(
      `UPDATE restaurantes_schema.restaurantes
       SET mesas_disponibles = mesas_disponibles + $1
       WHERE id = $2 AND (mesas_disponibles + $1) >= 0
       RETURNING *`,
      [delta, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(409).json({ error: 'Restaurante no encontrado o sin mesas disponibles suficientes' });
    }
    res.json({ restaurante: result.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[restaurantes-service] ${APP_VERSION} escuchando en puerto ${PORT}`);
});
