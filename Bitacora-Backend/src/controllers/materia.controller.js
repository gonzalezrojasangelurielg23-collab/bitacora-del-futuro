const MateriaModel  = require('../models/materia.model');

const MateriaController = {

  // POST /api/materias
  async crear(req, res) {
    const { nombre_mat, semestre } = req.body;

    if (!nombre_mat || !semestre) {
      return res.status(400).json({
        error  : true,
        mensaje: 'El nombre y el semestre son obligatorios'
      });
    }

    try {
      const id = await MateriaModel.crear(
        nombre_mat.trim(),
        String(semestre).trim() // Nos aseguramos de que se maneje como string por si mandan número
      );

      res.status(201).json({
        error  : false,
        mensaje: 'Materia creada correctamente',
        data   : { id_materia: id }
      });

    } catch (err) {
      console.error('❌ Error al crear materia:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al crear materia'
      });
    }
  },

  // GET /api/materias
  async obtenerTodas(req, res) {
    try {
      const materias = await MateriaModel.obtenerTodas();
      res.json({
        error: false,
        data : materias
      });
    } catch (err) {
      console.error('❌ Error al obtener materias:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al obtener materias'
      });
    }
  },

  // GET /api/materias/:id
  async obtenerUna(req, res) {
    const { id } = req.params;

    try {
      const materia = await MateriaModel.buscarPorId(id);

      if (!materia) {
        return res.status(404).json({
          error  : true,
          mensaje: 'Materia no encontrada'
        });
      }

      res.json({
        error: false,
        data : materia
      });

    } catch (err) {
      console.error('❌ Error al obtener materia:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al obtener materia'
      });
    }
  },

  // PUT /api/materias/:id
  async actualizar(req, res) {
    const { id }                  = req.params;
    const { nombre_mat, semestre } = req.body;

    if (!nombre_mat || !semestre) {
      return res.status(400).json({
        error  : true,
        mensaje: 'El nombre y el semestre son obligatorios'
      });
    }

    try {
      const afectados = await MateriaModel.actualizar(
        id,
        nombre_mat.trim(),
        String(semestre).trim()
      );

      if (afectados === 0) {
        return res.status(404).json({
          error  : true,
          mensaje: 'Materia no encontrada'
        });
      }

      res.json({
        error  : false,
        mensaje: 'Materia actualizada correctamente'
      });

    } catch (err) {
      console.error('❌ Error al actualizar materia:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al actualizar materia'
      });
    }
  },

  // DELETE /api/materias/:id (soft delete)
  async eliminar(req, res) {
    const { id } = req.params;

    try {
      const afectados = await MateriaModel.eliminar(id);

      if (afectados === 0) {
        return res.status(404).json({
          error  : true,
          mensaje: 'Materia no encontrada'
        });
      }

      res.json({
        error  : false,
        mensaje: 'Materia desactivada correctamente'
      });

    } catch (err) {
      console.error('❌ Error al eliminar materia:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al eliminar materia'
      });
    }
  },

  // POST /api/materias/asignar
  async asignarProfesor(req, res) {
    const { id_materia, grupo, periodo } = req.body;
    // 🛡️ Extraído automáticamente del token inyectado por el middleware de forma segura
    const id_profesor = req.profesor.id; 

    if (!id_materia || !grupo || !periodo) {
      return res.status(400).json({
        error  : true,
        mensaje: 'Todos los campos son obligatorios'
      });
    }

    try {
      const id = await MateriaModel.asignarProfesor(
        id_profesor,
        id_materia,
        grupo.trim().toUpperCase(), // Normalizamos a mayúsculas para mantener orden (ej: 4cm11 -> 4CM11)
        periodo.trim()
      );

      res.status(201).json({
        error  : false,
        mensaje: 'Materia asignada al profesor correctamente',
        data   : { id_profesor_materia: id }
      });

    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({
          error  : true,
          mensaje: 'Ya estás asignado a esta materia en ese grupo y periodo'
        });
      }
      console.error('❌ Error al asignar profesor:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al asignar profesor'
      });
    }
  },

  // GET /api/materias/mis-materias
  async obtenerPorProfesor(req, res) {
    // 🛡️ Recuperamos el ID del profesor directamente de su sesión/token
    const id_profesor = req.profesor.id; 

    try {
      const materias = await MateriaModel.obtenerPorProfesor(id_profesor);
      res.json({
        error: false,
        data : materias
      });
    } catch (err) {
      console.error('❌ Error al obtener materias del profesor:', err);
      res.status(500).json({
        error  : true,
        mensaje: 'Error al obtener materias del profesor'
      });
    }
  }

};

module.exports = MateriaController;