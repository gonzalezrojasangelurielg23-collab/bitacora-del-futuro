const express              = require('express');
const router               = express.Router();
const AsistenciaController = require('../controllers/asistencia.controller');
const verificarToken       = require('../middlewares/auth.middleware');
 
// ─── Rutas públicas (alumno, sin token) ──────────────────────
 
// POST /api/asistencias/registrar
router.post('/registrar', AsistenciaController.registrar);
 
// ─── Rutas protegidas (requieren token del profesor) ─────────
 
// GET /api/asistencias/clase/:id_clase
router.get('/clase/:id_clase',                verificarToken, AsistenciaController.obtenerPorClase);
 
// GET /api/asistencias/riesgo/:id_profesor_materia
router.get('/riesgo/:id_profesor_materia',    verificarToken, AsistenciaController.alumnosEnRiesgo);
 
// GET /api/asistencias/historial/:boleta
router.get('/historial/:boleta',              verificarToken, AsistenciaController.historialAlumno);
 
// GET /api/asistencias/reporte/:id_clase
router.get('/reporte/:id_clase',              verificarToken, AsistenciaController.reporteClase);
 
// GET /api/asistencias/reporte-materia/:id_profesor_materia
router.get('/reporte-materia/:id_profesor_materia', verificarToken, AsistenciaController.reporteMateria);
 
// GET /api/asistencias/dashboard/:boleta
router.get('/dashboard/:boleta',              verificarToken, AsistenciaController.dashboardAlumno);
 
module.exports = router;
 