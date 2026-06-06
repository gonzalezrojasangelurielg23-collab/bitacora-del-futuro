const app  = require('./src/app');
const pool = require('./src/db/connection');
require('dotenv').config();

const PORT = process.env.PORT || 3000;

// Arrancar servidor
const server = app.listen(PORT, () => {
  console.log('==========================================');
  console.log(`🎓 Bitácora del Futuro Backend`);
  console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
  console.log(`📦 Ambiente: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🗄️  Base de datos: ${process.env.DB_NAME}`);
  console.log('==========================================');
});

// ============================================================
// MANEJO DE CIERRE LIMPIO (Graceful Shutdown)
// ============================================================
const apagarServidorLimpio = async (signal) => {
  console.log(`\n⚠️  Recibida señal ${signal}. Apagando el backend de forma segura...`);

  server.close(async () => {
    console.log('🛑 Servidor Express cerrado (No se aceptan más peticiones).');

    try {
      await pool.end();
      console.log('🗄️  Pool de conexiones a MySQL cerrado limpiamente.');
      process.exit(0);
    } catch (err) {
      console.error('❌ Error al cerrar el pool de MySQL durante el apagado:', err);
      process.exit(1);
    }
  });
};

// Escuchar cuando presionas Ctrl+C en la terminal
process.on('SIGINT',  () => apagarServidorLimpio('SIGINT'));

// Escuchar señales de apagado del sistema
process.on('SIGTERM', () => apagarServidorLimpio('SIGTERM'));