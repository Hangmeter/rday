const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    user: process.env.DB_USER || 'admin',
    host: process.env.DB_HOST || 'postgres',
    database: process.env.DB_NAME || 'rday_db',
    password: process.env.DB_PASSWORD || 'pass',
    port: process.env.DB_PORT || 5432,
});

// API: получить всех героев
app.get('/api/heroes', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, name, surname, patronymic, role, status, comment FROM heroes ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/heroes/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, surname, patronymic, role, status, comment } = req.body;
    
    const result = await pool.query(
      `UPDATE heroes 
       SET name = $1, surname = $2, patronymic = $3, role = $4, status = $5, comment = $6
       WHERE id = $7 
       RETURNING *`,
      [name, surname, patronymic, role, status, comment, id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Герой не найден' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// API: получить все связи
app.get('/api/relations', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT 
                r.subject1_id,
                h1.name as subject1_name,
                h1.role as subject1_role,
                r.subject2_id,
                h2.name as subject2_name,
                h2.role as subject2_role,
                r.relation_type,
                r.reason,
                r.novella,
                r.relation_year
            FROM relations r
            JOIN heroes h1 ON r.subject1_id = h1.id
            JOIN heroes h2 ON r.subject2_id = h2.id
            ORDER BY r.id
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// API: получить все события
app.get('/api/events', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, name, event_year, description FROM events ORDER BY event_year');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// API: получить все объекты
app.get('/api/objects', async (req, res) => {
    try {
        const result = await pool.query('SELECT id, name, type, fate FROM objects ORDER BY name');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Получить все уникальные роли
app.get('/api/roles', async (req, res) => {
  try {
    const result = await pool.query('SELECT DISTINCT role FROM heroes WHERE role IS NOT NULL ORDER BY role');
    res.json(result.rows.map(r => r.role));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Получить все уникальные статусы
app.get('/api/statuses', async (req, res) => {
  try {
    const result = await pool.query('SELECT DISTINCT status FROM heroes WHERE status IS NOT NULL ORDER BY status');
    res.json(result.rows.map(r => r.status));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
    console.log(`🚀 Сервер запущен на http://localhost:${port}`);
});