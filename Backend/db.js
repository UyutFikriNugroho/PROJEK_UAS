const { Pool } = require('pg');

// Gunakan URL koneksi dari environment variable, atau default ke postgres lokal
const dbConfig = {
    connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/cms_profile',
    ssl: process.env.DATABASE_URL ? { rejectUnauthorized: false } : false
};

const pool = new Pool(dbConfig);

pool.on('error', (err) => {
    console.error('Koneksi database PostgreSQL terputus:', err);
});

// Kueri pembuatan tabel dengan sintaks PostgreSQL (SERIAL PRIMARY KEY)
const createTableQuery = `
    CREATE TABLE IF NOT EXISTS articles (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) DEFAULT NULL,
        content TEXT DEFAULT NULL,
        writer VARCHAR(100) DEFAULT NULL
    );
`;

pool.query(createTableQuery, (err, res) => {
    if (err) {
        console.error('Gagal membuat tabel articles:', err);
    } else {
        console.log('PostgreSQL: Tabel articles siap digunakan.');
    }
});

module.exports = pool;
