const bcrypt        = require('bcryptjs');
const jwt           = require('jsonwebtoken');
const ProfesorModel = require('../models/profesor.model');
const AlumnoModel   = require('../models/alumno.model');
const pool          = require('../db/connection');
 
const AuthController = {
 
  // ─── PROFESOR ────────────────────────────────────────────
 
  async verificarProfesor(req, res) {
    const { correo } = req.body;
 
    if (!correo) {
      return res.status(400).json({
        error: true,
        mensaje: 'El correo institucional es obligatorio'
      });
    }
 
    try {
      // Usa SP: sp_login_profesor
      const [rows] = await pool.query(
        'CALL sp_login_profesor(?)',
        [correo.trim()]
      );
      const profesor = rows[0][0];
 
      if (!profesor) {
        return res.status(404).json({
          error: true,
          mensaje: 'Profesor no encontrado'
        });
      }
 
      return res.json({
        error: false,
        requiere_crear_pin: !profesor.Pin_Hash,
        mensaje: !profesor.Pin_Hash
          ? 'Primera vez detectada. Crea tu PIN de acceso.'
          : 'Profesor verificado',
        data: {
          id_profesor: profesor.Id_Profesor,
          correo     : profesor.Correo_Institucional,
          nombre     : profesor.Nombre
        }
      });
    } catch (err) {
      console.error('❌ Error en verificarProfesor:', err);
      return res.status(500).json({ error: true, mensaje: 'Error en el servidor' });
    }
  },
 
  async crearPinProfesor(req, res) {
    const { correo, pin, confirmar_pin } = req.body;
 
    if (!correo || !pin || !confirmar_pin) {
      return res.status(400).json({
        error: true,
        mensaje: 'Correo, PIN y confirmación son obligatorios'
      });
    }
 
    if (pin !== confirmar_pin) {
      return res.status(400).json({ error: true, mensaje: 'Los PIN no coinciden' });
    }
 
    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({
        error: true,
        mensaje: 'El PIN debe tener entre 4 y 6 dígitos numéricos'
      });
    }
 
    try {
      // Usa SP: sp_login_profesor
      const [rows] = await pool.query('CALL sp_login_profesor(?)', [correo.trim()]);
      const profesor = rows[0][0];
 
      if (!profesor) {
        return res.status(404).json({ error: true, mensaje: 'Profesor no encontrado' });
      }
 
      if (profesor.Pin_Hash) {
        return res.status(409).json({
          error: true,
          mensaje: 'Este profesor ya tiene un PIN registrado'
        });
      }
 
      const pin_hash = await bcrypt.hash(pin, 10);
      await ProfesorModel.actualizarPin(profesor.Id_Profesor, pin_hash);
 
      // Registrar intento exitoso
      await pool.query(
        'CALL sp_registrar_intento_login(?, TRUE)',
        [profesor.Id_Profesor]
      );
 
      const token = jwt.sign(
        { id: profesor.Id_Profesor, rol: 'profesor', nombre: profesor.Nombre },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );
 
      return res.status(201).json({
        error  : false,
        mensaje: 'PIN creado correctamente',
        data   : {
          token,
          rol     : 'profesor',
          profesor: {
            id         : profesor.Id_Profesor,
            nombre     : profesor.Nombre,
            apellido_pat: profesor.Apellido_Pat,
            apellido_mat: profesor.Apellido_Mat,
            correo     : profesor.Correo_Institucional
          }
        }
      });
    } catch (err) {
      console.error('❌ Error en crearPinProfesor:', err);
      return res.status(500).json({ error: true, mensaje: 'Error en el servidor' });
    }
  },
 
  async login(req, res) {
    const { correo, pin } = req.body;
 
    if (!correo || !pin) {
      return res.status(400).json({
        error  : true,
        mensaje: 'El correo institucional y el PIN son obligatorios'
      });
    }
 
    if (!/^\d{4,6}$/.test(pin)) {
      return res.status(400).json({
        error  : true,
        mensaje: 'El PIN debe tener entre 4 y 6 dígitos numéricos'
      });
    }
 
    try {
      // Usa SP: sp_login_profesor
      const [rows] = await pool.query('CALL sp_login_profesor(?)', [correo.trim()]);
      const profesor = rows[0][0];
 
      if (!profesor) {
        return res.status(401).json({ error: true, mensaje: 'Credenciales incorrectas' });
      }
 
      if (!profesor.Pin_Hash) {
        return res.status(403).json({
          error            : true,
          requiere_crear_pin: true,
          mensaje          : 'Primera vez detectada. Debes crear tu PIN de acceso.'
        });
      }
 
      // Verifica intentos fallidos — usa SP: SP_VerificarIntentosLogin
      const [intentosRows] = await pool.query(
        'CALL SP_VerificarIntentosLogin(?, ?, ?)',
        [profesor.Id_Profesor, 5, 15]
      );
      const intentos = intentosRows[0][0];
 
      if (intentos.resultado === 'BLOQUEADO') {
        return res.status(429).json({
          error  : true,
          mensaje: 'Cuenta bloqueada por intentos fallidos. Espera 15 minutos.'
        });
      }
 
      const pinValido = await bcrypt.compare(pin, profesor.Pin_Hash);
 
      // Registra el intento — usa SP: sp_registrar_intento_login
      await pool.query(
        'CALL sp_registrar_intento_login(?, ?)',
        [profesor.Id_Profesor, pinValido]
      );
 
      if (!pinValido) {
        return res.status(401).json({ error: true, mensaje: 'Credenciales incorrectas' });
      }
 
      const token = jwt.sign(
        { id: profesor.Id_Profesor, rol: 'profesor', nombre: profesor.Nombre },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
      );
 
      return res.json({
        error  : false,
        mensaje: 'Login exitoso',
        data   : {
          token,
          rol     : 'profesor',
          profesor: {
            id          : profesor.Id_Profesor,
            nombre      : profesor.Nombre,
            apellido_pat: profesor.Apellido_Pat,
            apellido_mat: profesor.Apellido_Mat,
            correo      : profesor.Correo_Institucional
          }
        }
      });
    } catch (err) {
      console.error('❌ Error en login:', err);
      return res.status(500).json({ error: true, mensaje: 'Error en el servidor' });
    }
  },
 
  async registro(req, res) {
    const { nombre, apellido_pat, apellido_mat, correo, pin } = req.body;
 
    if (!nombre || !apellido_pat || !apellido_mat || !correo) {
      return res.status(400).json({
        error  : true,
        mensaje: 'Nombre, apellidos y correo son obligatorios'
      });
    }
 
    try {
      let pin_hash = null;
 
      if (pin) {
        if (!/^\d{4,6}$/.test(pin)) {
          return res.status(400).json({
            error  : true,
            mensaje: 'El PIN debe tener entre 4 y 6 dígitos numéricos'
          });
        }
        pin_hash = await bcrypt.hash(pin, 10);
      }
 
      const id = await ProfesorModel.crear(
        nombre.trim(), apellido_pat.trim(),
        apellido_mat.trim(), correo.trim(), pin_hash
      );
 
      return res.status(201).json({
        error  : false,
        mensaje: 'Profesor registrado correctamente',
        data   : { id_profesor: id }
      });
    } catch (err) {
      console.error('❌ Error en registro:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al registrar profesor' });
    }
  },
 
  // ─── ALUMNO ──────────────────────────────────────────────
 
  async registroAlumno(req, res) {
    const { boleta, nombre, apellido_pat, apellido_mat, carrera, device_id } = req.body;
 
    if (!boleta || !nombre || !apellido_pat || !apellido_mat || !device_id) {
      return res.status(400).json({
        error  : true,
        mensaje: 'Boleta, nombre, apellidos y device_id son obligatorios'
      });
    }
 
    try {
      // Verifica si el alumno ya existe
      const existente = await AlumnoModel.buscarPorBoleta(boleta);
 
      if (existente) {
        return res.status(409).json({
          error  : true,
          mensaje: 'Esta boleta ya está registrada'
        });
      }
 
      // Crea el alumno
      await AlumnoModel.crear(
        boleta, nombre.trim(),
        apellido_pat.trim(), apellido_mat.trim(),
        carrera || 'Tronco Común'
      );
 
      // Vincula el dispositivo — usa SP: sp_login_alumno
      const [rows] = await pool.query(
        'CALL sp_login_alumno(?, ?)',
        [boleta, device_id]
      );
      const resultado = rows[0][0];
 
      if (resultado.resultado !== 'OK') {
        return res.status(400).json({
          error  : true,
          mensaje: 'Error al vincular el dispositivo'
        });
      }
 
      const token = jwt.sign(
        { boleta, rol: 'alumno', nombre: nombre.trim() },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );
 
      return res.status(201).json({
        error  : false,
        mensaje: 'Registro exitoso',
        data   : {
          token,
          rol   : 'alumno',
          alumno: {
            boleta,
            nombre      : nombre.trim(),
            apellido_pat: apellido_pat.trim(),
            apellido_mat: apellido_mat.trim(),
            carrera     : carrera || 'Tronco Común'
          }
        }
      });
    } catch (err) {
      console.error('❌ Error en registroAlumno:', err);
      return res.status(500).json({ error: true, mensaje: 'Error al registrar alumno' });
    }
  },
 
  async loginAlumno(req, res) {
    const { boleta, device_id } = req.body;
 
    if (!boleta || !device_id) {
      return res.status(400).json({
        error  : true,
        mensaje: 'Boleta y device_id son obligatorios'
      });
    }
 
    try {
      // Usa SP: sp_login_alumno
      const resultado = await AlumnoModel.login(boleta, device_id);
 
      if (!resultado || resultado.resultado !== 'OK') {
        const mensajes = {
          ALUMNO_NO_ENCONTRADO: 'Alumno no encontrado. Regístrate primero.',
          ALUMNO_INACTIVO     : 'Tu cuenta está inactiva. Contacta a soporte.',
          DEVICE_NO_COINCIDE  : 'Este dispositivo no está autorizado para esta boleta.'
        };
 
        return res.status(401).json({
          error  : true,
          mensaje: mensajes[resultado?.resultado] || 'Error de autenticación',
          codigo : resultado?.resultado
        });
      }
 
      const token = jwt.sign(
        { boleta: resultado.Boleta, rol: 'alumno', nombre: resultado.Nombre_Alu },
        process.env.JWT_SECRET,
        { expiresIn: '30d' }
      );
 
      return res.json({
        error  : false,
        mensaje: 'Login exitoso',
        data   : {
          token,
          rol   : 'alumno',
          alumno: {
            boleta      : resultado.Boleta,
            nombre      : resultado.Nombre_Alu,
            apellido_pat: resultado.Apellido_Pat,
            apellido_mat: resultado.Apellido_Mat,
            carrera     : resultado.Carrera
          }
        }
      });
    } catch (err) {
      console.error('❌ Error en loginAlumno:', err);
      return res.status(500).json({ error: true, mensaje: 'Error en el servidor' });
    }
  }
 
};
 
module.exports = AuthController;