const pool = require('../db/connection');
 
// Función auxiliar para calcular la distancia GPS en metros
function calcularDistanciaHaversine(lat1, lon1, lat2, lon2) {
  const R    = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
 
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
return R * c;
}
 
const AsistenciaController = {
 
  // POST /api/asistencias/registrar
async registrar(req, res) {
  const { codigo, device_id } = req.body;
  const boleta   = parseInt(req.body.boleta);
  const latitud  = parseFloat(req.body.latitud);
  const longitud = parseFloat(req.body.longitud);

  if (!codigo || !boleta || !device_id || !latitud || !longitud) {
    return res.status(400).json({
      error  : true,
      mensaje: 'Todos los campos son obligatorios'
    });
  }
 
    try {
      // PASO 1: Valida el código — usa SP: SP_ValidarCodigoClase
      const [validRows] = await pool.query(
        'CALL SP_ValidarCodigoClase(?)',
        [codigo]
      );
      const validacion = validRows[0][0];
 
      if (validacion.resultado !== 'OK') {
        const mensajes = {
          CODIGO_INVALIDO  : 'Código inválido o clase no activa',
          CLASE_FINALIZADA : 'La clase ya fue finalizada',
          VENTANA_CERRADA  : 'La ventana de asistencia está cerrada',
          VENTANA_EXPIRADA : 'La ventana de asistencia ha expirado'
        };
 
        return res.status(400).json({
          error  : true,
          mensaje: mensajes[validacion.resultado] || 'Error al validar código'
        });
      }
 
      const { Id_Clase: id_clase, Latitud, Longitud, Radio_Metros } = validacion;
 
      // PASO 2: Validar geocerca
      const distancia = calcularDistanciaHaversine(
        parseFloat(Latitud), parseFloat(Longitud),
        parseFloat(latitud), parseFloat(longitud)
      );
 
      if (distancia > parseFloat(Radio_Metros)) {
        return res.status(400).json({
          error  : true,
          mensaje: `Fuera del salón (${Math.round(distancia)}m de distancia)`
        });
      }
 
      // PASO 3: Obtener datos de la clase para calcular retardo
const [claseRows] = await pool.query(
  "SELECT Iniciada_En, Duracion_Ventana_Segundos FROM Clase WHERE Id_Clase = ?",
  [id_clase]
);

const clase = claseRows[0];

if (!clase) {
  return res.status(404).json({
    ok: false,
    mensaje: "Clase no encontrada",
  });
}

const ahora = new Date();
const tiempoTranscurrido =
  (ahora - new Date(clase.Iniciada_En)) / 60000;

const toleranciaMinutos =
  (clase.Duracion_Ventana_Segundos || 60) / 60;

const tarde = tiempoTranscurrido > toleranciaMinutos;

      // PASO 4: Registrar asistencia — usa SP: SP_RegistrarAsistencia
      const [registroRows] = await pool.query(
        'CALL sp_registrar_asistencia(?, ?, ?, ?, ?, ?)',
        [
    id_clase,
    boleta,
    device_id,
    parseFloat(latitud),   // latitud del alumno (ya viene en req.body)
    parseFloat(longitud),  // longitud del alumno (ya viene en req.body)
    tarde                  // boolean true/false
  ]
);

      const resultado = registroRows[0][0];

      if (resultado.resultado !== 'OK') {
        const mensajes = {
          CLASE_NO_ENCONTRADA: 'Clase no encontrada',
          CLASE_FINALIZADA   : 'La clase ya fue finalizada',
          VENTANA_CERRADA    : 'La ventana de asistencia está cerrada',
          VENTANA_EXPIRADA   : 'La ventana de asistencia ha expirado',
          DEVICE_NO_COINCIDE : 'Dispositivo no autorizado para esta boleta',
          YA_REGISTRADO      : 'Ya registraste asistencia en esta clase'
        };

        return res.status(400).json({
          error  : true,
          mensaje: mensajes[resultado.resultado] || 'Error al registrar asistencia'
        });
      }
 
      return res.status(201).json({
        error  : false,
        mensaje: tarde
          ? 'Asistencia registrada con retardo'
          : 'Asistencia registrada correctamente',
        data   : { tarde }
      });
 
    } catch (err) {
      console.error('❌ Error al registrar asistencia:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al registrar asistencia' });
    }
  },
 
  // GET /api/asistencias/clase/:id_clase
  async obtenerPorClase(req, res) {
    const { id_clase } = req.params;
 
    try {
      // Usa SP: sp_asistencias_por_clase
      const [rows] = await pool.query(
        'CALL sp_asistencias_por_clase(?)',
        [id_clase]
      );
 
      // Usa SP: sp_estadisticas_clase
      const [statsRows] = await pool.query(
        'CALL sp_estadisticas_clase(?)',
        [id_clase]
      );
 
      return res.json({
        error: false,
        data : {
          estadisticas: statsRows[0][0],
          asistencias : rows[0]
        }
      });
 
    } catch (err) {
      console.error('❌ Error al obtener asistencias:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener asistencias' });
    }
  },
 
  // GET /api/asistencias/riesgo/:id_profesor_materia
  async alumnosEnRiesgo(req, res) {
    const { id_profesor_materia } = req.params;
 
    try {
      // Usa SP: SP_AlumnosEnRiesgo
      const [rows] = await pool.query(
        'CALL SP_AlumnosEnRiesgo(?)',
        [id_profesor_materia]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener alumnos en riesgo:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener alumnos en riesgo' });
    }
  },
 
  // GET /api/asistencias/historial/:boleta
  async historialAlumno(req, res) {
    const { boleta } = req.params;
 
    try {
      // Usa SP: sp_historial_alumno
      const [rows] = await pool.query(
        'CALL sp_historial_alumno(?)',
        [boleta]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener historial:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener historial' });
    }
  },
 
  // GET /api/asistencias/reporte/:id_clase
  async reporteClase(req, res) {
    const { id_clase } = req.params;
 
    try {
      // Usa SP: SP_ReporteClase
      const [reporteRows] = await pool.query(
        'CALL SP_ReporteClase(?)',
        [id_clase]
      );
 
      // Datos de la clase
      const [claseRows] = await pool.query(
        `SELECT c.*, m.Nombre_Mat, pm.Grupo, pm.Periodo
         FROM Clase c
         JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
         JOIN Materia m ON pm.Id_Materia = m.Id_Materia
         WHERE c.Id_Clase = ?`,
        [id_clase]
      );
 
      const clase = claseRows[0];
 
      return res.json({
        error: false,
        data : {
          clase  : {
            materia   : clase?.Nombre_Mat,
            grupo     : clase?.Grupo,
            fecha     : clase?.Iniciada_En,
            finalizada: clase?.Finalizada_En
          },
          reporte: reporteRows[0]
        }
      });
 
    } catch (err) {
      console.error('❌ Error al obtener reporte:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener reporte' });
    }
  },
 
  // GET /api/asistencias/reporte-materia/:id_profesor_materia
  async reporteMateria(req, res) {
    const { id_profesor_materia } = req.params;
 
    try {
      // Usa SP: SP_ReporteMateria
      const [rows] = await pool.query(
        'CALL SP_ReporteMateria(?)',
        [id_profesor_materia]
      );
 
      return res.json({ error: false, data: rows[0] });
 
    } catch (err) {
      console.error('❌ Error al obtener reporte de materia:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener reporte de materia' });
    }
  },
 
  // GET /api/asistencias/dashboard/:boleta
  async dashboardAlumno(req, res) {
    const { boleta } = req.params;
 
    try {
      // Usa SP: SP_AlumnoDashboard
      const [rows] = await pool.query(
        'CALL SP_AlumnoDashboard(?)',
        [boleta]
      );
 
      return res.json({ error: false, data: rows[0][0] });
 
    } catch (err) {
      console.error('❌ Error al obtener dashboard:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al obtener dashboard' });
    }
  }
 
};
 
module.exports = AsistenciaController;