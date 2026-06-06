const express    = require('express');
const router     = express.Router();
const AuthController = require('../controllers/auth.controller');
 
// ─── PROFESOR ────────────────────────────────────────────────
 
// POST /api/auth/registro
router.post('/registro', AuthController.registro);
 
// POST /api/auth/verificar-profesor
router.post('/verificar-profesor', AuthController.verificarProfesor);
 
// POST /api/auth/crear-pin-profesor
router.post('/crear-pin-profesor', AuthController.crearPinProfesor);
 
// POST /api/auth/login
router.post('/login', AuthController.login);
 
// ─── ALUMNO ──────────────────────────────────────────────────
 
// POST /api/auth/registro-alumno  (primera vez — crea cuenta y vincula dispositivo)
router.post('/registro-alumno', AuthController.registroAlumno);
 
// POST /api/auth/login-alumno  (siguiente vez — solo boleta + device_id)
router.post('/login-alumno', AuthController.loginAlumno);
 
module.exports = router;
 