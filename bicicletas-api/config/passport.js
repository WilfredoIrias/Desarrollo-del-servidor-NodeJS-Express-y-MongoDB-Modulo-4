const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const Usuario = require('../models/usuario');

passport.serializeUser((usuario, done) => {
    done(null, usuario.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const usuario = await Usuario.findById(id);
        done(null, usuario);
    } catch (error) {
        done(error, null);
    }
});

passport.use('local', new LocalStrategy({
    usernameField: 'email',
    passwordField: 'password'
}, async (email, password, done) => {
    try {
        const usuario = await Usuario.findOne({ email });
        if (!usuario) {
            return done(null, false, { message: 'Credenciales incorrectas' });
        }

        if (!usuario.verificado) {
            return done(null, false, { message: 'Cuenta no verificada' });
        }

        const isValid = await usuario.compararPassword(password);
        if (!isValid) {
            return done(null, false, { message: 'Credenciales incorrectas' });
        }

        return done(null, usuario);
    } catch (error) {
        return done(error);
    }
}));

const jwtOpts = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET
};

passport.use('jwt', new JwtStrategy(jwtOpts, async (payload, done) => {
    try {
        const usuario = await Usuario.findById(payload.sub);
        if (!usuario) {
            return done(null, false);
        }
        return done(null, usuario);
    } catch (error) {
        return done(error, false);
    }
}));

module.exports = passport;