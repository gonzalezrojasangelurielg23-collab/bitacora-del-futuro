const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host    : process.env.DB_HOST,
  user    : process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port    : parseInt(process.env.DB_PORT || '3306'),

  // Gestión de conexiones
  waitForConnections: true,
  connectionLimit   : parseInt(process.env.DB_CONNECTION_LIMIT || '20'),
  queueLimit        : 0,

  // Resiliencia
  enableKeepAlive     : true,
  keepAliveInitialDelay: 10000,

  // Hora de México
  timezone: '-06:00',
});

// Prueba de conexión al arrancar
pool.getConnection()
  .then(connection => {
    console.log('🚀 Conexión exitosa a la Bitácora del Futuro (MySQL Pool Listo).');
    connection.release();
  })
  .catch(err => {
    console.error('❌ Error crítico: No se pudo conectar a la base de datos:', err.message);
  });

module.exports = pool;