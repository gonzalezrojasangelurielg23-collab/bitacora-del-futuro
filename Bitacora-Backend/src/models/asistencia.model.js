const pool = require('../db/connection');

const AsistenciaModel = {

  // Registrar asistencia
  async registrar(id_clase, boleta, latitud_alumno, longitud_alumno, tarde) {
    const [resultado] = await pool.query(
      `INSERT INTO Asistencia (Id_Clase, Boleta, Latitud_Alumno, Longitud_Alumno, Tarde, Dispositivo_OK)
       VALUES (?, ?, ?, ?, ?, TRUE)`,
      [id_clase, boleta, latitud_alumno, longitud_alumno, tarde]
    );
    return resultado.insertId;
  },

  // Verificar si el alumno ya registró en esta clase
  async yaRegistro(id_clase, boleta) {
    const [rows] = await pool.query(
      `SELECT Id_Asistencia FROM Asistencia
       WHERE Id_Clase = ? AND Boleta = ?`,
      [id_clase, boleta]
    );
    return rows.length > 0;
  },

  // Obtener asistencias de una clase en tiempo real
  async obtenerPorClase(id_clase) {
    const [rows] = await pool.query(
      `SELECT 
        a.Id_Asistencia,
        a.Boleta,
        al.Nombre_Alu,
        al.Apellido_Pat,
        al.Apellido_Mat,
        a.Tarde,
        a.Registrada_En,
        a.Latitud_Alumno,
        a.Longitud_Alumno
       FROM Asistencia a
       JOIN Alumno al ON a.Boleta = al.Boleta
       WHERE a.Id_Clase = ?
       ORDER BY a.Registrada_En ASC`,
      [id_clase]
    );
    return rows;
  },

  // Estadísticas de una clase
  async estadisticasClase(id_clase) {
    const [rows] = await pool.query(
      `SELECT
        COUNT(*)                                          as total,
        SUM(CASE WHEN Tarde = FALSE THEN 1 ELSE 0 END)  as a_tiempo,
        SUM(CASE WHEN Tarde = TRUE  THEN 1 ELSE 0 END)  as tarde
       FROM Asistencia
       WHERE Id_Clase = ?`,
      [id_clase]
    );
    return rows[0];
  },

  // Alumnos con asistencia perfecta en una materia
  async alumnosPerfectos(id_profesor_materia) {
    const [rows] = await pool.query(
      `SELECT 
        al.Boleta,
        al.Nombre_Alu,
        al.Apellido_Pat,
        al.Apellido_Mat,
        COUNT(a.Id_Asistencia) as total_asistencias
       FROM Alumno al
       JOIN Asistencia a  ON al.Boleta = a.Boleta
       JOIN Clase c       ON a.Id_Clase = c.Id_Clase
       WHERE c.Id_Profesor_Materia = ?
       GROUP BY al.Boleta
       HAVING COUNT(a.Id_Asistencia) = (
         SELECT COUNT(*) FROM Clase
         WHERE Id_Profesor_Materia = ? AND Activa = FALSE
       )
       ORDER BY al.Apellido_Pat ASC`,
      [id_profesor_materia, id_profesor_materia]
    );
    return rows;
  },

  // Alumnos en riesgo de reprobar (menos del 80% de asistencia)
  async alumnosEnRiesgo(id_profesor_materia) {
    const [rows] = await pool.query(
      `SELECT 
        al.Boleta,
        al.Nombre_Alu,
        al.Apellido_Pat,
        al.Apellido_Mat,
        COUNT(a.Id_Asistencia)                              as asistencias,
        (SELECT COUNT(*) FROM Clase 
         WHERE Id_Profesor_Materia = ? 
         AND Activa = FALSE)                                as total_clases,
        ROUND(COUNT(a.Id_Asistencia) * 100.0 / 
         NULLIF((SELECT COUNT(*) FROM Clase 
                 WHERE Id_Profesor_Materia = ? 
                 AND Activa = FALSE), 0), 1)                as porcentaje
       FROM Alumno al
       LEFT JOIN Asistencia a ON al.Boleta = a.Boleta
       LEFT JOIN Clase c      ON a.Id_Clase = c.Id_Clase 
                              AND c.Id_Profesor_Materia = ?
       GROUP BY al.Boleta
       HAVING porcentaje < 80 OR porcentaje IS NULL
       ORDER BY porcentaje ASC`,
      [id_profesor_materia, id_profesor_materia, id_profesor_materia]
    );
    return rows;
  },

  // Reporte completo de una clase para exportar
  async reporteClase(id_clase) {
    const [rows] = await pool.query(
      `SELECT 
        al.Boleta,
        al.Nombre_Alu,
        al.Apellido_Pat,
        al.Apellido_Mat,
        al.Carrera,
        CASE WHEN a.Id_Asistencia IS NOT NULL THEN 'Presente' ELSE 'Ausente' END as Estado,
        CASE WHEN a.Tarde = TRUE THEN 'Sí' ELSE 'No' END                         as Tarde,
        a.Registrada_En                                                           as Hora_Registro
       FROM Alumno al
       LEFT JOIN Asistencia a ON al.Boleta = a.Boleta AND a.Id_Clase = ?
       ORDER BY al.Apellido_Pat ASC`,
      [id_clase]
    );
    return rows;
  },

  // Historial personal del alumno
  async historialAlumno(boleta) {
    const [rows] = await pool.query(
      `SELECT 
        a.Id_Asistencia,
        m.Nombre_Mat,
        p.Nombre,
        p.Apellido_Pat,
        pm.Grupo,
        c.Iniciada_En,
        a.Tarde,
        a.Registrada_En
       FROM Asistencia a
       JOIN Clase c             ON a.Id_Clase = c.Id_Clase
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       JOIN Materia m           ON pm.Id_Materia = m.Id_Materia
       JOIN Profesor p          ON pm.Id_Profesor = p.Id_Profesor
       WHERE a.Boleta = ?
       ORDER BY a.Registrada_En DESC`,
      [boleta]
    );
    return rows;
  }

};

module.exports = AsistenciaModel;