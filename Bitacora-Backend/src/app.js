const express = require('express');
const cors    = require('cors');
require('dotenv').config();

// Importar rutas
const authRoutes       = require('./routes/auth.routes');
const alumnoRoutes     = require('./routes/alumno.routes');
const materiaRoutes    = require('./routes/materia.routes');
const claseRoutes      = require('./routes/clase.routes');
const asistenciaRoutes = require('./routes/asistencia.routes');

const app = express();

// ==========================================
// Middlewares para Desarrollo Local
// ==========================================
app.use(cors());
app.use(express.json());

// ==========================================
// Rutas de la Aplicación
// ==========================================
app.use('/api/auth',        authRoutes);
app.use('/api/alumnos',     alumnoRoutes);
app.use('/api/materias',    materiaRoutes);
app.use('/api/clases',      claseRoutes);
app.use('/api/asistencias', asistenciaRoutes);

// Ruta de diagnóstico (Health Check)
app.get('/', (req, res) => {
  res.json({
    mensaje : '🎓 Bitácora del Futuro API funcionando en LOCAL',
    version : '1.0.0',
    estado  : 'OK'
  });
});

// ==========================================
// Manejo de Errores (Modo Developer)
// ==========================================

// Middleware para rutas 404
app.use((req, res) => {
  res.status(404).json({
    error   : 'Ruta no encontrada',
    mensaje : `La ruta ${req.originalUrl} no existe`
  });
});

// Middleware global de errores
app.use((err, req, res, next) => {
  console.error('❌ [Error en Backend]:', err.stack);

  res.status(err.status || 500).json({
    error   : true,
    mensaje : err.message,
    stack   : process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

module.exports = app;