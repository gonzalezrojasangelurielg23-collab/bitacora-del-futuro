const express            = require('express');
const router             = express.Router();
const MateriaController  = require('../controllers/materia.controller');
const verificarToken     = require('../middlewares/auth.middleware');

// ==========================================
// 1. Rutas Estáticas / Acciones Especiales
// ==========================================

// POST /api/materias/asignar → Asignar profesor a materia (ID tomado del JWT)
router.post('/asignar', verificarToken, MateriaController.asignarProfesor);

// GET /api/materias/mis-materias → Obtener la carga académica del profesor logueado
router.get('/mis-materias', verificarToken, MateriaController.obtenerPorProfesor);


// ==========================================
// 2. Rutas del Catálogo General (Colección)
// ==========================================

// POST /api/materias → Crear una nueva materia en el catálogo global
router.post('/', verificarToken, MateriaController.crear);

// GET /api/materias → Obtener todas las materias activas
router.get('/', verificarToken, MateriaController.obtenerTodas);


// ==========================================
// 3. Rutas Dinámicas (Por ID de Materia)
// ==========================================

// GET /api/materias/:id → Obtener una materia específica
router.get('/:id', verificarToken, MateriaController.obtenerUna);

// PUT /api/materias/:id → Actualizar datos de una materia
router.put('/:id', verificarToken, MateriaController.actualizar);

// DELETE /api/materias/:id → Desactivar materia (Soft delete)
router.delete('/:id', verificarToken, MateriaController.eliminar);

module.exports = router;