const express = require('express');
const router = express.Router();
const passport = require('passport');
const jwt = require('jsonwebtoken');
require('../config/passport-google');
require('../config/passport-facebook');

const generarToken = (usuarioId) => {
    return jwt.sign(
        { sub: usuarioId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

router.get('/google',
    passport.authenticate('google', {
        scope: ['profile', 'email']
    })
);

router.get('/google/callback',
    passport.authenticate('google', {
        failureRedirect: '/login',
        session: false
    }),
    (req, res) => {
        const token = generarToken(req.user._id);

        if (req.accepts('html')) {
            res.send(`
                <html>
                <body style="font-family: Arial; text-align: center; padding: 50px;">
                    <h1>✅ Autenticacion Exitosa</h1>
                    <p>Has iniciado sesion con Google correctamente.</p>
                    <p>Tu token JWT:</p>
                    <code style="background: #f4f4f4; padding: 10px; display: block; margin: 20px;">${token}</code>
                    <a href="/dashboard" style="display: inline-block; padding: 10px 20px; background: #667eea; color: white; text-decoration: none; border-radius: 5px;">Ir al Dashboard</a>
                </body>
                </html>
            `);
        } else {
            res.json({
                success: true,
                token,
                usuario: req.user
            });
        }
    }
);

router.get('/facebook',
    passport.authenticate('facebook', {
        scope: ['email']
    })
);

router.get('/facebook/callback',
    passport.authenticate('facebook', {
        failureRedirect: '/login',
        session: false
    }),
    (req, res) => {
        const token = generarToken(req.user._id);

        if (req.accepts('html')) {
            res.send(`
                <html>
                <body style="font-family: Arial; text-align: center; padding: 50px;">
                    <h1>✅ Autenticacion Exitosa</h1>
                    <p>Has iniciado sesion con Facebook correctamente.</p>
                    <p>Tu token JWT:</p>
                    <code style="background: #f4f4f4; padding: 10px; display: block; margin: 20px;">${token}</code>
                    <a href="/dashboard" style="display: inline-block; padding: 10px 20px; background: #667eea; color: white; text-decoration: none; border-radius: 5px;">Ir al Dashboard</a>
                </body>
                </html>
            `);
        } else {
            res.json({
                success: true,
                token,
                usuario: req.user
            });
        }
    }
);

router.get('/token/facebook/:accessToken', async (req, res) => {
    try {
        const Usuario = require('../models/usuario');
        const data = await Usuario.validarTokenFacebook(req.params.accessToken);

        res.json({
            success: true,
            data
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

module.exports = router;