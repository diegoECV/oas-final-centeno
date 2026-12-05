const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3003;
const APP_VERSION = process.env.APP_VERSION || 'v1.1.0';
const RELEASE_BANNER = process.env.RELEASE_BANNER || 'MesaCañete v1.1.0 (CI/CD OIDC)';
const RESTAURANTES_URL = process.env.RESTAURANTES_URL || 'http://restaurantes-service:3001';
const CLIENTES_URL = process.env.CLIENTES_URL || 'http://clientes-service:3002';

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
  await pool.query('CREATE SCHEMA IF NOT EXISTS reservas_schema;');
  await pool.query(`
    CREATE TABLE IF NOT EXISTS reservas_schema.reservas (
      id SERIAL PRIMARY KEY,
      cliente_id INTEGER NOT NULL,
      cliente_nombre VARCHAR(140) NOT NULL,
      restaurante_id INTEGER NOT NULL,
      restaurante_nombre VARCHAR(140) NOT NULL,
      fecha_hora VARCHAR(60) NOT NULL,
      personas INTEGER NOT NULL DEFAULT 2,
      estado VARCHAR(30) NOT NULL DEFAULT 'CONFIRMADA',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);
  schemaReady = true;
}

(async function bootInit() {
  for (let i = 1; i <= 15; i++) {
    try {
      await ensureSchema();
      console.log('[reservas-service] Esquema reservas_schema listo.');
      return;
    } catch (e) {
      console.error(`[reservas-service] Intento DB ${i}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 2500));
    }
  }
})();

app.get(['/health', '/healthz', '/api/reservas/health'], (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'reservas-service',
    version: APP_VERSION,
    banner: RELEASE_BANNER,
    pod: process.env.HOSTNAME || 'local',
  });
});

app.get('/api/reservas/ready', async (_req, res) => {
  try {
    await ensureSchema();
    await pool.query('SELECT 1');
    res.status(200).json({ status: 'ready', service: 'reservas-service' });
  } catch (err) {
    res.status(503).json({ status: 'not_ready', error: err.message });
  }
});

// Endpoint controlado para probar la alarma CloudWatch 5XX del ALB en Fase 6
app.get('/api/reservas/simulate-5xx', (_req, res) => {
  console.error('[reservas-service] Error 500 simulado intencionalmente para prueba de alarma CloudWatch/SNS');
  res.status(500).json({ error: 'Error 500 simulado para validación de alarma CloudWatch' });
});

app.get('/api/reservas', async (_req, res) => {
  try {
    await ensureSchema();
    const result = await pool.query('SELECT * FROM reservas_schema.reservas ORDER BY id DESC');
    res.json({
      service: 'reservas-service',
      version: APP_VERSION,
      banner: RELEASE_BANNER,
      pod: process.env.HOSTNAME || 'local',
      count: result.rows.length,
      reservas: result.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CU3: Orquesta comunicación HTTP con clientes-service y restaurantes-service vía K8s Services
app.post('/api/reservas', async (req, res) => {
  const { cliente_id, restaurante_id, fecha_hora, personas = 2 } = req.body || {};
  if (!cliente_id || !restaurante_id || !fecha_hora) {
    return res.status(400).json({ error: 'cliente_id, restaurante_id y fecha_hora son obligatorios' });
  }

  try {
    await ensureSchema();

    // 1. Llamada inter-servicio a clientes-service
    const cliResp = await fetch(`${CLIENTES_URL}/api/clientes/${cliente_id}`);
    if (!cliResp.ok) {
      return res.status(404).json({ error: `Cliente ${cliente_id} no encontrado en clientes-service` });
    }
    const cliente = await cliResp.json();

    // 2. Llamada inter-servicio a restaurantes-service para validar y descontar 1 mesa
    const restResp = await fetch(`${RESTAURANTES_URL}/api/restaurantes/${restaurante_id}/mesas`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: -1 }),
    });
    if (!restResp.ok) {
      const errBody = await restResp.json().catch(() => ({}));
      return res.status(restResp.status).json({ error: errBody.error || 'No se pudo reservar mesa' });
    }
    const { restaurante } = await restResp.json();

    // 3. Persistir reserva en esquema propio (reservas_schema)
    const insert = await pool.query(
      `INSERT INTO reservas_schema.reservas
        (cliente_id, cliente_nombre, restaurante_id, restaurante_nombre, fecha_hora, personas, estado)
       VALUES ($1,$2,$3,$4,$5,$6,'CONFIRMADA') RETURNING *`,
      [cliente.id, cliente.nombre, restaurante.id, restaurante.nombre, fecha_hora, parseInt(personas, 10) || 2]
    );

    console.log(`[reservas-service] Reserva #${insert.rows[0].id} confirmada: ${cliente.nombre} -> ${restaurante.nombre}`);
    res.status(201).json({
      version: APP_VERSION,
      reserva: insert.rows[0],
      mesas_restantes: restaurante.mesas_disponibles,
    });
  } catch (err) {
    console.error('[reservas-service] Error creando reserva:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// CU4: Cancelar reserva y devolver mesa a restaurantes-service
app.delete('/api/reservas/:id', async (req, res) => {
  try {
    await ensureSchema();
    const del = await pool.query('DELETE FROM reservas_schema.reservas WHERE id = $1 RETURNING *', [req.params.id]);
    if (del.rows.length === 0) return res.status(404).json({ error: 'Reserva no encontrada' });

    const reserva = del.rows[0];
    await fetch(`${RESTAURANTES_URL}/api/restaurantes/${reserva.restaurante_id}/mesas`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta: 1 }),
    }).catch(() => {});

    res.json({ message: 'Reserva cancelada y mesa liberada', reserva });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[reservas-service] ${APP_VERSION} escuchando en puerto ${PORT}`);
});
