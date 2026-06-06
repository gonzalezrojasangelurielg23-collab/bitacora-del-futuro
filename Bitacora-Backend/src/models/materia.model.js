const pool = require('../db/connection');

const MateriaModel = {

  // Crear materia
  async crear(nombre_mat, semestre) {
    const [resultado] = await pool.query(
      `INSERT INTO Materia (Nombre_Mat, Semestre) VALUES (?, ?)`,
      [nombre_mat, semestre]
    );
    return resultado.insertId;
  },

  // Obtener todas las materias (Filtrando solo las que están activas)
  async obtenerTodas() {
    const [rows] = await pool.query(
      `SELECT Id_Materia, Nombre_Mat, Semestre, Activo, Creado_En 
       FROM Materia 
       WHERE Activo = TRUE 
       ORDER BY Semestre ASC, Nombre_Mat ASC`
    );
    return rows;
  },

  // Buscar materia por ID (Asegurando que siga activa)
  async buscarPorId(id) {
    const [rows] = await pool.query(
      `SELECT Id_Materia, Nombre_Mat, Semestre, Activo, Creado_En 
       FROM Materia 
       WHERE Id_Materia = ? AND Activo = TRUE`,
      [id]
    );
    return rows[0];
  },

  // Actualizar materia
  async actualizar(id, nombre_mat, semestre) {
    const [resultado] = await pool.query(
      `UPDATE Materia SET Nombre_Mat = ?, Semestre = ? WHERE Id_Materia = ?`,
      [nombre_mat, semestre, id]
    );
    return resultado.affectedRows;
  },

  // 🛡️ Borrado Lógico: Cambia el estado a inactivo en lugar de hacer un DELETE físico
  async eliminar(id) {
    const [resultado] = await pool.query(
      `UPDATE Materia SET Activo = FALSE WHERE Id_Materia = ?`,
      [id]
    );
    return resultado.affectedRows;
  },

  // Asignar profesor a materia (Crea registro en Profesor_Materia)
  async asignarProfesor(id_profesor, id_materia, grupo, periodo) {
    const [resultado] = await pool.query(
      `INSERT INTO Profesor_Materia (Id_Profesor, Id_Materia, Grupo, Periodo) VALUES (?, ?, ?, ?)`,
      [id_profesor, id_materia, grupo, periodo]
    );
    return resultado.insertId;
  },

  // Obtener materias de un profesor (Garantizando que la materia esté activa)
  async obtenerPorProfesor(id_profesor) {
    const [rows] = await pool.query(
      `SELECT 
        pm.Id_Profesor_Materia,
        m.Id_Materia,
        m.Nombre_Mat,
        m.Semestre,
        pm.Grupo,
        pm.Periodo
       FROM Profesor_Materia pm
       JOIN Materia m ON pm.Id_Materia = m.Id_Materia
       WHERE pm.Id_Profesor = ? AND m.Activo = TRUE
       ORDER BY m.Nombre_Mat ASC`,
      [id_profesor]
    );
    return rows;
  }

};

module.exports = MateriaModel;