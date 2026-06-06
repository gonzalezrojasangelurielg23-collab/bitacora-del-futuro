const pool   = require('../db/connection');
const crypto = require('crypto');
 
const ClaseController = {
 
  // POST /api/clases
  async crear(req, res) {
    const {
      id_profesor_materia,
      latitud,
      longitud,
      radio_metros,
      duracion_ventana_segundos
    } = req.body;
 
    const id_profesor = req.profesor.id;
 
    if (!id_profesor_materia || !latitud || !longitud) {
      return res.status(400).json({
        error  : true,
        mensaje: 'La materia, latitud y longitud son obligatorias'
      });
    }
 
    try {
      // Verifica si ya tiene una clase activa — usa SP: SP_ClaseActivaProfesor
      const [activaRows] = await pool.query(
        'CALL SP_ClaseActivaProfesor(?)',
        [id_profesor]
      );
      const activa = activaRows[0][0];
 
      if (activa.resultado === 'CLASE_ACTIVA') {
        return res.status(400).json({
          error  : true,
          mensaje: 'Ya tienes una clase activa. Finalízala antes de crear una nueva.',
          data   : activa
        });
      }
 
      // Genera QR token único
      const qr_token       = crypto.randomUUID();
      const codigo_respaldo = Math.floor(100000 + Math.random() * 900000).toString();
      const qr_expira_en = new Date(Date.now() + 5 * 60 * 1000);
 
      // Usa SP: sp_crear_clase
      const [rows] = await pool.query(
        'CALL sp_crear_clase(?, ?, ?, ?, ?, ?, ?, ?)',
        [
          id_profesor_materia,
          latitud,
          longitud,
          radio_metros              || 50,
          duracion_ventana_segundos || 60,
          qr_token,
          qr_expira_en,
          codigo_respaldo
        ]
      );
 
      const clase = rows[0][0];
 
      return res.status(201).json({
        error  : false,
        mensaje: 'Clase creada correctamente',
        data   : clase
      });
 
    } catch (err) {
      console.error('❌ Error al crear clase:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al crear clase' });
    }
  },
 
  // PUT /api/clases/:id/abrir-ventana
  async abrirVentana(req, res) {
    const { id } = req.params;
 
    try {
      // Busca la clase para obtener la duración
      const [claseRows] = await pool.query(
        `SELECT Id_Clase, Activa, Duracion_Ventana_Segundos FROM Clase WHERE Id_Clase = ?`,
        [id]
      );
      const clase = claseRows[0];
 
      if (!clase) {
        return res.status(404).json({ error: true, mensaje: 'Clase no encontrada' });
      }
 
      if (!clase.Activa) {
        return res.status(400).json({ error: true, mensaje: 'La clase ya fue finalizada' });
      }
 
      const ahora           = new Date();
      const duracion        = clase.Duracion_Ventana_Segundos || 300;
      const ventana_expira  = new Date(ahora.getTime() + duracion * 1000);
      const codigo_respaldo = Math.floor(100000 + Math.random() * 900000).toString();
 
      // Usa SP: sp_abrir_ventana
      const [rows] = await pool.query(
        'CALL sp_abrir_ventana(?, ?, ?, ?)',
        [id, ventana_expira, codigo_respaldo, ahora]
      );
 
      const claseActualizada = rows[0][0];
 
      return res.json({
        error  : false,
        mensaje: `Ventana abierta por ${duracion} segundos`,
        data   : claseActualizada
      });
 
    } catch (err) {
      console.error('❌ Error al abrir ventana:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al abrir ventana' });
    }
  },
 
  // PUT /api/clases/:id/cerrar-ventana
  async cerrarVentana(req, res) {
    const { id } = req.params;
 
    try {
      // Usa SP: sp_cerrar_ventana
      const [rows] = await pool.query('CALL sp_cerrar_ventana(?)', [id]);
      const clase  = rows[0][0];
 
      return res.json({
        error  : false,
        mensaje: 'Ventana de asistencia cerrada',
        data   : clase
      });
 
    } catch (err) {
      console.error('❌ Error al cerrar ventana:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al cerrar ventana' });
    }
  },
 
  // PUT /api/clases/:id/finalizar
  async finalizar(req, res) {
    const { id } = req.params;
 
    try {
      // Usa SP: sp_finalizar_clase
      const [rows]    = await pool.query('CALL sp_finalizar_clase(?)', [id]);
      const resultado = rows[0][0];
 
      if (!resultado?.filas_afectadas) {
        return res.status(404).json({ error: true, mensaje: 'Clase no encontrada' });
      }
 
      return res.json({ error: false, mensaje: 'Clase finalizada correctamente' });
 
    } catch (err) {
      console.error('❌ Error al finalizar clase:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al finalizar clase' });
    }
  },
 
  // GET /api/clases/activas
  async obtenerActivas(req, res) {
    const id_profesor = req.profesor.id;
     
    try {
      // Usa SP: sp_clases_activas_profesor
      const [rows] = await pool.query(
        'CALL sp_clases_activas_profesor(?)',
        [id_profesor]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener clases activas:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener clases activas' });
    }
  },
 
  // GET /api/clases/historial
  async obtenerHistorial(req, res) {
    const id_profesor = req.profesor.id;

    try {
      // Usa SP: sp_historial_clases_profesor
      const [rows] = await pool.query(
        'CALL sp_historial_clases_profesor(?)',
        [id_profesor]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener historial:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener historial' });
    }
  },
 
  // GET /api/clases/:id
  async obtenerUna(req, res) {
    const { id } = req.params;
 
    try {
      const [rows] = await pool.query(
        `SELECT c.*, m.Nombre_Mat, pm.Grupo, pm.Periodo
         FROM Clase c
         JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
         JOIN Materia m ON pm.Id_Materia = m.Id_Materia
         WHERE c.Id_Clase = ?`,
        [id]
      );
 
      const clase = rows[0];
 
      if (!clase) {
        return res.status(404).json({ error: true, mensaje: 'Clase no encontrada' });
      }
 
      return res.json({ error: false, data: clase });
 
    } catch (err) {
      console.error('❌ Error al obtener clase:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener clase' });
    }
  },
 
  // GET /api/clases/materias
  async obtenerMaterias(req, res) {
    const id_profesor = req.profesor.id;
 
    try {
      // Usa SP: SP_MateriasProfesor
      const [rows] = await pool.query(
        'CALL SP_MateriasProfesor(?)',
        [id_profesor]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener materias:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener materias' });
    }
  },
 
  // GET /api/clases/estadisticas
  async obtenerEstadisticas(req, res) {
    const id_profesor = req.profesor.id;
 
    try {
      // Usa SP: SP_EstadisticasProfesor
      const [rows] = await pool.query(
        'CALL SP_EstadisticasProfesor(?)',
        [id_profesor]
      );
 
      return res.json({ error: false, data: rows[0][0] });
 
    } catch (err) {
      console.error('❌ Error al obtener estadísticas:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener estadísticas' });
    }
  }
 
};
 
module.exports = ClaseController;