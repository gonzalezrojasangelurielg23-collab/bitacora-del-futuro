const pool = require('../db/connection');

const ClaseModel = {

  // Crear una nueva clase
  async crear(id_profesor_materia, latitud, longitud, radio_metros, tolerancia_minutos, duracion_ventana_segundos, qr_token, qr_expira_en, codigo_respaldo) {
    const [resultado] = await pool.query(
      `INSERT INTO Clase (
        Id_Profesor_Materia, Latitud, Longitud, Radio_Metros,
        Tolerancia_Minutos, Duracion_Ventana_Segundos,
        QR_Token, QR_Expira_En, Codigo_Respaldo,
        Iniciada_En -- 🟢 AÑADIDO: Guardar la hora de creación de la sesión
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`, // 🟢 AÑADIDO: NOW()
      [id_profesor_materia, latitud, longitud, radio_metros,
       tolerancia_minutos, duracion_ventana_segundos,
       qr_token, qr_expira_en, codigo_respaldo]
    );
    return resultado.insertId;
  },

  // Abrir ventana de asistencia
  async abrirVentana(id_clase, ventana_expira_en, codigo_respaldo, ahora) {
    await pool.query(
      `UPDATE Clase SET
        Permitir_Asistencia = TRUE,
        Ventana_Expira_En   = ?,
        Codigo_Respaldo     = ?,
        Iniciada_En         = ? -- 🟢 MODIFICADO: Sincroniza el tiempo para evaluar retardos
       WHERE Id_Clase = ?`,
      [ventana_expira_en, codigo_respaldo, ahora, id_clase] // 🟢 MODIFICADO: Inyectamos 'ahora'
    );
  },

  // Cerrar ventana de asistencia
  async cerrarVentana(id_clase) {
    await pool.query(
      `UPDATE Clase SET
        Permitir_Asistencia = FALSE,
        Ventana_Expira_En   = NULL
       WHERE Id_Clase = ?`,
      [id_clase]
    );
  },

  // Buscar clase por ID
  async buscarPorId(id_clase) {
    const [rows] = await pool.query(
      `SELECT 
        c.*,
        m.Nombre_Mat,
        pm.Grupo,
        pm.Periodo
       FROM Clase c
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       JOIN Materia m            ON pm.Id_Materia = m.Id_Materia
       WHERE c.Id_Clase = ?`,
      [id_clase]
    );
    return rows[0];
  },

  // Buscar clase por QR token
  async buscarPorQR(qr_token) {
    const [rows] = await pool.query(
      `SELECT c.*, pm.Id_Profesor
       FROM Clase c
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       WHERE c.QR_Token = ? AND c.Activa = TRUE`,
      [qr_token]
    );
    return rows[0];
  },

  // Obtener clases activas del profesor
  async obtenerActivasPorProfesor(id_profesor) {
    const [rows] = await pool.query(
      `SELECT 
        c.Id_Clase,
        c.Iniciada_En,
        c.Tolerancia_Minutos,
        c.Radio_Metros,
        c.Activa,
        c.Permitir_Asistencia,
        c.Ventana_Expira_En,
        c.Codigo_Respaldo,
        m.Nombre_Mat,
        pm.Grupo,
        pm.Periodo,
        COUNT(a.Id_Asistencia) as total_asistencias
       FROM Clase c
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       JOIN Materia m            ON pm.Id_Materia = m.Id_Materia
       LEFT JOIN Asistencia a   ON c.Id_Clase = a.Id_Clase
       WHERE pm.Id_Profesor = ? AND c.Activa = TRUE
       GROUP BY c.Id_Clase
       ORDER BY c.Iniciada_En DESC`,
      [id_profesor]
    );
    return rows;
  },

  // Historial de clases del profesor
  async obtenerHistorialPorProfesor(id_profesor) {
    const [rows] = await pool.query(
      `SELECT 
        c.Id_Clase,
        c.Iniciada_En,
        c.Finalizada_En,
        c.Activa,
        m.Nombre_Mat,
        pm.Grupo,
        pm.Periodo,
        COUNT(a.Id_Asistencia) as total_asistencias
       FROM Clase c
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       JOIN Materia m            ON pm.Id_Materia = m.Id_Materia
       LEFT JOIN Asistencia a   ON c.Id_Clase = a.Id_Clase
       WHERE pm.Id_Profesor = ?
       GROUP BY c.Id_Clase
       ORDER BY c.Iniciada_En DESC`,
      [id_profesor]
    );
    return rows;
  },

  // Finalizar clase
  async finalizar(id_clase) {
    const [resultado] = await pool.query(
      `UPDATE Clase SET
        Activa              = FALSE,
        Finalizada_En       = NOW(),
        QR_Token            = NULL,
        Codigo_Respaldo     = NULL,
        Permitir_Asistencia = FALSE,
        Ventana_Expira_En   = NULL
       WHERE Id_Clase = ?`,
      [id_clase]
    );
    return resultado.affectedRows;
  },

  // Contador de clases dadas en el semestre
  async contarClasesSemestre(id_profesor, periodo) {
    const [rows] = await pool.query(
      `SELECT COUNT(*) as total
       FROM Clase c
       JOIN Profesor_Materia pm ON c.Id_Profesor_Materia = pm.Id_Profesor_Materia
       WHERE pm.Id_Profesor = ? AND pm.Periodo = ? AND c.Activa = FALSE`,
      [id_profesor, periodo]
    );
    return rows[0].total;
  }

};

module.exports = ClaseModel;