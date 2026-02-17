const passport = require('passport');
const FacebookStrategy = require('passport-facebook').Strategy;
const Usuario = require('../models/usuario');

passport.use('facebook', new FacebookStrategy({
    clientID: process.env.FACEBOOK_APP_ID,
    clientSecret: process.env.FACEBOOK_APP_SECRET,
    callbackURL: process.env.FACEBOOK_CALLBACK_URL,
    profileFields: ['id', 'emails', 'name', 'picture.type(large)'],
    proxy: true
}, async (accessToken, refreshToken, profile, done) => {
    try {
        await Usuario.validarTokenFacebook(accessToken);
        const usuario = await Usuario.findOneOrCreateByFacebook(profile);
        return done(null, usuario);
    } catch (error) {
        return done(error, null);
    }
}));

module.exports = passport;