const mysql = require('mysql2');

// Gunakan URL koneksi jika disediakan, jika tidak gunakan konfigurasi per bagian
const dbConfig = process.env.DATABASE_URL || {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || undefined,
    port: process.env.DB_PORT || 3306
};

const db = mysql.createConnection(dbConfig);

db.connect((err) => {
    if (err) {
        console.error('Koneksi MySQL gagal. Pastikan database Anda berjalan dan kredensial benar!', err);
        return;
    }
    console.log('MySQL Server terhubung.');

    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS articles (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) DEFAULT NULL,
            content TEXT DEFAULT NULL,
            writer VARCHAR(100) DEFAULT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `;

    // Jika sudah terhubung ke database tertentu (seperti pada cloud database), langsung buat tabel
    if (db.config.database) {
        db.query(createTableQuery, (err) => {
            if (err) {
                console.error('Gagal membuat tabel articles:', err);
            } else {
                console.log(`Menggunakan database '${db.config.database}'. Tabel articles siap digunakan.`);
            }
        });
    } else {
        // Fallback lokalan jika belum ada database yang dipilih (misal XAMPP pertama kali)
        db.query('CREATE DATABASE IF NOT EXISTS cms_profile', (err) => {
            if (err) {
                console.error('Gagal membuat database cms_profile:', err);
                return;
            }

            db.query('USE cms_profile', (err) => {
                if (err) {
                    console.error('Gagal memilih database cms_profile:', err);
                    return;
                }

                db.query(createTableQuery, (err) => {
                    if (err) {
                        console.error('Gagal membuat tabel articles:', err);
                    } else {
                        console.log('Database cms_profile dan tabel articles siap digunakan.');
                    }
                });
            });
        });
    }
});

module.exports = db;
