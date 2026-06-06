const jwt = require('jsonwebtoken');
const AlumnoModel = require('../models/alumno.model');

const AlumnoController = {
  // POST /api/alumnos/vincular-dispositivo
  async vincularDispositivo(req, res) {
    const { nombre_completo, boleta, device_id } = req.body;

    if (!nombre_completo || !boleta || !device_id) {
      return res.status(400).json({
        error: true,
        mensaje: 'Nombre completo, boleta y dispositivo son obligatorios'
      });
    }

    if (!/^\d{8,10}$/.test(String(boleta))) {
      return res.status(400).json({
        error: true,
        mensaje: 'La boleta debe tener entre 8 y 10 dígitos'
      });
    }

    try {
      const alumno = await AlumnoModel.buscarPorBoleta(boleta);

      if (!alumno) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      const dispositivoUsado = await AlumnoModel.buscarPorDevice(device_id);

      if (dispositivoUsado && String(dispositivoUsado.Boleta) !== String(boleta)) {
        return res.status(409).json({
          error: true,
          mensaje: 'Este dispositivo ya está vinculado a otra boleta'
        });
      }

      if (alumno.Device_ID && alumno.Device_ID !== device_id) {
        return res.status(409).json({
          error: true,
          mensaje: 'Esta boleta ya está vinculada a otro dispositivo'
        });
      }

      if (!alumno.Device_ID) {
        const afectados = await AlumnoModel.vincularDevice(boleta, device_id);

        if (afectados === 0) {
          return res.status(409).json({
            error: true,
            mensaje: 'No se pudo vincular el dispositivo'
          });
        }
      }

      const token = jwt.sign(
        {
          boleta: alumno.Boleta,
          rol: 'alumno',
          nombre: alumno.Nombre_Alu
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      return res.json({
        error: false,
        mensaje: 'Alumno vinculado correctamente',
        data: {
          token,
          rol: 'alumno',
          alumno: {
            boleta: alumno.Boleta,
            nombre: alumno.Nombre_Alu,
            apellido_pat: alumno.Apellido_Pat,
            apellido_mat: alumno.Apellido_Mat,
            carrera: alumno.Carrera,
            device_id
          }
        }
      });

    } catch (err) {
      console.error('❌ Error al vincular dispositivo:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al vincular dispositivo'
      });
    }
  },

  // POST /api/alumnos/login
  async login(req, res) {
    const { boleta, device_id } = req.body;

    if (!boleta || !device_id) {
      return res.status(400).json({
        error: true,
        mensaje: 'Boleta y dispositivo son obligatorios'
      });
    }

    if (!/^\d{8,10}$/.test(String(boleta))) {
      return res.status(400).json({
        error: true,
        mensaje: 'La boleta debe tener entre 8 y 10 dígitos'
      });
    }

    try {
      const alumno = await AlumnoModel.buscarPorBoleta(boleta);

      if (!alumno) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      if (!alumno.Device_ID) {
        return res.status(403).json({
          error: true,
          requiere_vinculacion: true,
          mensaje: 'Este alumno aún no tiene un dispositivo vinculado'
        });
      }

      if (alumno.Device_ID !== device_id) {
        return res.status(403).json({
          error: true,
          mensaje: 'Este dispositivo no corresponde a la boleta registrada'
        });
      }

      const token = jwt.sign(
        {
          boleta: alumno.Boleta,
          rol: 'alumno',
          nombre: alumno.Nombre_Alu
        },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );

      return res.json({
        error: false,
        mensaje: 'Login de alumno exitoso',
        data: {
          token,
          rol: 'alumno',
          alumno: {
            boleta: alumno.Boleta,
            nombre: alumno.Nombre_Alu,
            apellido_pat: alumno.Apellido_Pat,
            apellido_mat: alumno.Apellido_Mat,
            carrera: alumno.Carrera,
            device_id: alumno.Device_ID
          }
        }
      });

    } catch (err) {
      console.error('❌ Error en login alumno:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error en el servidor'
      });
    }
  },

  // POST /api/alumnos
  async crear(req, res) {
    const { boleta, nombre, apellido_pat, apellido_mat, carrera } = req.body;

    if (!boleta || !nombre || !apellido_pat || !apellido_mat) {
      return res.status(400).json({
        error: true,
        mensaje: 'Todos los campos son obligatorios'
      });
    }

    if (!/^\d+$/.test(String(boleta))) {
      return res.status(400).json({
        error: true,
        mensaje: 'La boleta debe contener únicamente números'
      });
    }

    try {
      const alumnoExiste = await AlumnoModel.buscarPorBoleta(boleta);

      if (alumnoExiste) {
        return res.status(409).json({
          error: true,
          mensaje: 'Ya existe un alumno con esa boleta'
        });
      }

      await AlumnoModel.crear(
        boleta,
        nombre.trim(),
        apellido_pat.trim(),
        apellido_mat.trim(),
        carrera ? carrera.trim() : 'Tronco Común'
      );

      return res.status(201).json({
        error: false,
        mensaje: 'Alumno registrado correctamente',
        data: { boleta }
      });

    } catch (err) {
      console.error('❌ Error al crear alumno:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al registrar alumno'
      });
    }
  },

  // GET /api/alumnos
  async obtenerTodos(req, res) {
    try {
      const alumnos = await AlumnoModel.obtenerTodos();

      return res.json({
        error: false,
        data: alumnos
      });

    } catch (err) {
      console.error('❌ Error al obtener alumnos:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al obtener alumnos'
      });
    }
  },

  // GET /api/alumnos/:boleta
  async obtenerUno(req, res) {
    const { boleta } = req.params;

    try {
      const alumno = await AlumnoModel.buscarPorBoleta(boleta);

      if (!alumno) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      return res.json({
        error: false,
        data: alumno
      });

    } catch (err) {
      console.error('❌ Error al obtener alumno:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al obtener alumno'
      });
    }
  },

  // PUT /api/alumnos/:boleta
  async actualizar(req, res) {
    const { boleta } = req.params;
    const { nombre, apellido_pat, apellido_mat, carrera } = req.body;

    if (!nombre || !apellido_pat || !apellido_mat || !carrera) {
      return res.status(400).json({
        error: true,
        mensaje: 'Todos los campos son obligatorios'
      });
    }

    try {
      const afectados = await AlumnoModel.actualizar(
        boleta,
        nombre.trim(),
        apellido_pat.trim(),
        apellido_mat.trim(),
        carrera.trim()
      );

      if (afectados === 0) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      return res.json({
        error: false,
        mensaje: 'Alumno actualizado correctamente'
      });

    } catch (err) {
      console.error('❌ Error al actualizar alumno:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al actualizar alumno'
      });
    }
  },

  // DELETE /api/alumnos/:boleta
  async desactivar(req, res) {
    const { boleta } = req.params;

    try {
      const afectados = await AlumnoModel.desactivar(boleta);

      if (afectados === 0) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      return res.json({
        error: false,
        mensaje: 'Alumno desactivado correctamente'
      });

    } catch (err) {
      console.error('❌ Error al desactivar alumno:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al desactivar alumno'
      });
    }
  },

  // PUT /api/alumnos/:boleta/reset-device
  async resetearDevice(req, res) {
    const { boleta } = req.params;

    try {
      const afectados = await AlumnoModel.resetearDevice(boleta);

      if (afectados === 0) {
        return res.status(404).json({
          error: true,
          mensaje: 'Alumno no encontrado'
        });
      }

      return res.json({
        error: false,
        mensaje: 'Device ID reseteado correctamente. El alumno puede registrarse en un nuevo celular.'
      });

    } catch (err) {
      console.error('❌ Error al resetear device:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al resetear device'
      });
    }
  },

  // GET /api/alumnos/:boleta/historial
  async obtenerHistorial(req, res) {
    const { boleta } = req.params;

    try {
      const historial = await AlumnoModel.obtenerHistorial(boleta);
      const porcentaje = await AlumnoModel.obtenerPorcentaje(boleta);

      return res.json({
        error: false,
        data: {
          historial,
          estadisticas: {
            total_asistencias: porcentaje.total_asistencias,
            a_tiempo: porcentaje.a_tiempo,
            tarde: porcentaje.tarde
          }
        }
      });

    } catch (err) {
      console.error('❌ Error al obtener historial:', err);
      return res.status(500).json({
        error: true,
        mensaje: 'Error al obtener historial'
      });
    }
  }
};

module.exports = AlumnoController;