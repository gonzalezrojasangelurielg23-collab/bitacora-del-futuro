const pool = require('../db/connection');
 
const AlumnoModel = {
 
  // Crear alumno (Por defecto entra sin Device_ID vinculado)
  async crear(boleta, nombre, apellido_pat, apellido_mat, carrera) {
    const [resultado] = await pool.query(
      `INSERT INTO Alumno (Boleta, Nombre_Alu, Apellido_Pat, Apellido_Mat, Carrera, Device_ID)
       VALUES (?, ?, ?, ?, ?, NULL)`,
      [boleta, nombre, apellido_pat, apellido_mat, carrera || 'Tronco Común']
    );
    return resultado.affectedRows;
  },
 
  // Login alumno — usa SP_LoginAlumno (valida boleta + device_id)
  async login(boleta, device_id) {
    const [rows] = await pool.query(
      'CALL sp_login_alumno(?, ?)',
      [boleta, device_id]
    );
    return rows[0][0];
  },
 
  // Buscar alumno por boleta
  async buscarPorBoleta(boleta) {
    const [rows] = await pool.query(
      `SELECT Boleta, Nombre_Alu, Apellido_Pat, Apellido_Mat, Carrera, Device_ID, Activo, Creado_En 
       FROM Alumno 
       WHERE Boleta = ? AND Activo = TRUE`,
      [boleta]
    );
    return rows[0];
  },
 
  // Buscar alumno por Device_ID (login automático por hardware)
  async buscarPorDevice(device_id) {
    const [rows] = await pool.query(
      `SELECT 
        Boleta, Nombre_Alu, Apellido_Pat, Apellido_Mat,
        Carrera, Device_ID, Activo
       FROM Alumno 
       WHERE Device_ID = ? AND Activo = TRUE
       LIMIT 1`,
      [device_id]
    );
    return rows[0];
  },
 
  // Vincular Device_ID por primera vez
  async vincularDevice(boleta, device_id) {
    const [resultado] = await pool.query(
      `UPDATE Alumno 
       SET Device_ID = ? 
       WHERE Boleta = ? AND Activo = TRUE AND Device_ID IS NULL`,
      [device_id, boleta]
    );
    return resultado.affectedRows;
  },
 
  // Resetear Device_ID — usa SP_ResetearDispositivoAlumno
  async resetearDevice(boleta) {
    const [rows] = await pool.query(
      'CALL SP_ResetearDispositivoAlumno(?)',
      [boleta]
    );
    return rows[0][0]?.filas_afectadas || 0;
  },
 
  // Dashboard del alumno — usa SP_AlumnoDashboard
  async obtenerDashboard(boleta) {
    const [rows] = await pool.query(
      'CALL SP_AlumnoDashboard(?)',
      [boleta]
    );
    return rows[0][0];
  },
 
  // Asistencias del alumno por materia — usa SP_AsistenciaAlumnoMateria
  async obtenerAsistenciaPorMateria(boleta) {
    const [rows] = await pool.query(
      'CALL SP_AsistenciaAlumnoMateria(?)',
      [boleta]
    );
    return rows[0];
  },
 
  // Historial de asistencias — usa SP_HistorialAlumno
  async obtenerHistorial(boleta) {
    const [rows] = await pool.query(
      'CALL sp_historial_alumno(?)',
      [boleta]
    );
    return rows[0];
  },
 
  // Obtener todos los alumnos
  async obtenerTodos() {
    const [rows] = await pool.query(
      `SELECT Boleta, Nombre_Alu, Apellido_Pat, Apellido_Mat, Carrera, Activo, Creado_En
       FROM Alumno ORDER BY Apellido_Pat ASC`
    );
    return rows;
  },
 
  // Actualizar datos del alumno
  async actualizar(boleta, nombre, apellido_pat, apellido_mat, carrera) {
    const [resultado] = await pool.query(
      `UPDATE Alumno SET Nombre_Alu = ?, Apellido_Pat = ?, Apellido_Mat = ?, Carrera = ?
       WHERE Boleta = ?`,
      [nombre, apellido_pat, apellido_mat, carrera, boleta]
    );
    return resultado.affectedRows;
  },
 
  // Desactivar alumno (Soft delete)
  async desactivar(boleta) {
    const [resultado] = await pool.query(
      `UPDATE Alumno SET Activo = FALSE WHERE Boleta = ?`,
      [boleta]
    );
    return resultado.affectedRows;
  }
 
};
 
module.exports = AlumnoModel;
 