const passport = require('passport');

const autenticarJWT = (req, res, next) => {
    passport.authenticate('jwt', { session: false }, (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'No autorizado - Token invalido o expirado'
            });
        }
        req.user = user;
        next();
    })(req, res, next);
};

const autenticarLocal = passport.authenticate('local', {
    successRedirect: '/dashboard',
    failureRedirect: '/login',
    failureFlash: true
});

const verificarSesion = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.redirect('/login');
};

const verificarRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'No autorizado'
            });
        }
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: 'No tienes permisos para acceder a este recurso'
            });
        }
        next();
    };
};

module.exports = {
    autenticarJWT,
    autenticarLocal,
    verificarSesion,
    verificarRole
};