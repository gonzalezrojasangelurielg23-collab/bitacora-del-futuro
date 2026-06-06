const pool = require('../db/connection');

const ProfesorModel = {
  async crear(nombre, apellido_pat, apellido_mat, correo_institucional, pin_hash = null) {
    const [resultado] = await pool.query(
      `INSERT INTO Profesor 
       (Nombre, Apellido_Pat, Apellido_Mat, Correo_Institucional, Pin_Hash)
       VALUES (?, ?, ?, ?, ?)`,
      [nombre, apellido_pat, apellido_mat, correo_institucional, pin_hash]
    );

    return resultado.insertId;
  },

  async buscarPorId(id) {
    const [rows] = await pool.query(
      `SELECT Id_Profesor, Nombre, Apellido_Pat, Apellido_Mat,
              Correo_Institucional, Activo, Creado_En
       FROM Profesor 
       WHERE Id_Profesor = ?`,
      [id]
    );

    return rows[0];
  },

  async buscarPorCorreo(correo) {
    const [rows] = await pool.query(
      `SELECT Id_Profesor, Nombre, Apellido_Pat, Apellido_Mat,
              Correo_Institucional, Pin_Hash, Activo, Creado_En
       FROM Profesor
       WHERE Correo_Institucional = ?
         AND Activo = TRUE
       LIMIT 1`,
      [correo]
    );

    return rows[0];
  },

  async actualizarPin(id_profesor, pin_hash) {
    const [resultado] = await pool.query(
      `UPDATE Profesor
       SET Pin_Hash = ?
       WHERE Id_Profesor = ?
         AND Activo = TRUE`,
      [pin_hash, id_profesor]
    );

    return resultado.affectedRows;
  },

  async obtenerTodos() {
    const [rows] = await pool.query(
      `SELECT Id_Profesor, Nombre, Apellido_Pat, Apellido_Mat,
              Correo_Institucional, Activo, Creado_En
       FROM Profesor 
       ORDER BY Apellido_Pat ASC`
    );

    return rows;
  },

  async actualizar(id, nombre, apellido_pat, apellido_mat, correo_institucional) {
    const [resultado] = await pool.query(
      `UPDATE Profesor 
       SET Nombre = ?, 
           Apellido_Pat = ?, 
           Apellido_Mat = ?,
           Correo_Institucional = ?
       WHERE Id_Profesor = ?`,
      [nombre, apellido_pat, apellido_mat, correo_institucional, id]
    );

    return resultado.affectedRows;
  },

  async desactivar(id) {
    const [resultado] = await pool.query(
      `UPDATE Profesor 
       SET Activo = FALSE 
       WHERE Id_Profesor = ?`,
      [id]
    );

    return resultado.affectedRows;
  }
};

module.exports = ProfesorModel;