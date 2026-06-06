const jwt = require('jsonwebtoken');

const verificarToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token      = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      error  : true,
      mensaje: 'Acceso denegado. Token requerido.'
    });
  }

  try {
    const datos  = jwt.verify(token, process.env.JWT_SECRET);
    req.profesor = datos;
    next();
  } catch (err) {
    return res.status(403).json({
      error  : true,
      mensaje: 'Token inválido o expirado'
    });
  }
};

module.exports = verificarToken;