const express         = require('express');
const router          = express.Router();
const ClaseController = require('../controllers/clase.controller');
const verificarToken  = require('../middlewares/auth.middleware');
 
// ==========================================
// Rutas Estáticas
// ==========================================
 
router.get('/activas',       verificarToken, ClaseController.obtenerActivas);
router.get('/historial',     verificarToken, ClaseController.obtenerHistorial);
router.get('/materias',      verificarToken, ClaseController.obtenerMaterias);
router.get('/estadisticas',  verificarToken, ClaseController.obtenerEstadisticas);
router.post('/',             verificarToken, ClaseController.crear);
 
// ==========================================
// Rutas Dinámicas (Por ID)
// ==========================================
 
router.get('/:id',                verificarToken, ClaseController.obtenerUna);
router.put('/:id/abrir-ventana',  verificarToken, ClaseController.abrirVentana);
router.put('/:id/cerrar-ventana', verificarToken, ClaseController.cerrarVentana);
router.put('/:id/finalizar',      verificarToken, ClaseController.finalizar);
 
module.exports = router;
 