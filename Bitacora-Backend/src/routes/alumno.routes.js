const express = require('express');
const router = express.Router();

const AlumnoController = require('../controllers/alumno.controller');
const verificarToken = require('../middlewares/auth.middleware');

//
// RUTAS PÚBLICAS (sin JWT)
//

// Primera vinculación del alumno con su dispositivo
router.post(
  '/vincular-dispositivo',
  AlumnoController.vincularDispositivo
);

// Login del alumno usando boleta + device_id
router.post(
  '/login',
  AlumnoController.login
);

//
// RUTAS PROTEGIDAS (requieren JWT)
//

// Crear alumno
router.post(
  '/',
  verificarToken,
  AlumnoController.crear
);

// Obtener todos los alumnos
router.get(
  '/',
  verificarToken,
  AlumnoController.obtenerTodos
);

// Obtener alumno por boleta
router.get(
  '/:boleta',
  verificarToken,
  AlumnoController.obtenerUno
);

// Actualizar alumno
router.put(
  '/:boleta',
  verificarToken,
  AlumnoController.actualizar
);

// Desactivar alumno (soft delete)
router.delete(
  '/:boleta',
  verificarToken,
  AlumnoController.desactivar
);

// Resetear Device_ID
router.put(
  '/:boleta/reset-device',
  verificarToken,
  AlumnoController.resetearDevice
);

// Historial de asistencias
router.get(
  '/:boleta/historial',
  verificarToken,
  AlumnoController.obtenerHistorial
);

module.exports = router;