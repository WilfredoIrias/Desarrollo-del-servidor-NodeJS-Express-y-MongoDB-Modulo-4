const Usuario = require('../models/usuario');
const Token = require('../models/token');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { enviarEmailBienvenida, enviarEmailResetPassword } = require('../utils/email');

const generarToken = (usuarioId) => {
    return jwt.sign(
        { sub: usuarioId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
    );
};

const registro = async (req, res) => {
    try {
        const { email, password } = req.body;

        const usuarioExistente = await Usuario.findOne({ email });
        if (usuarioExistente) {
            if (req.accepts('html')) {
                req.flash('error', 'El email ya esta registrado');
                return res.redirect('/register');
            }
            return res.status(400).json({
                success: false,
                error: 'El email ya esta registrado'
            });
        }

        const usuario = await Usuario.create({
            email,
            password
        });

        const token = crypto.randomBytes(32).toString('hex');
        await Token.create({
            usuarioId: usuario._id,
            token,
            tipo: 'verificacion'
        });

        await enviarEmailBienvenida(usuario.email, usuario.email.split('@')[0], token);

        if (req.accepts('html')) {
            req.flash('success', 'Registro exitoso. Por favor verifica tu email');
            return res.redirect('/login');
        }

        res.status(201).json({
            success: true,
            message: 'Registro exitoso. Por favor verifica tu email'
        });
    } catch (error) {
        if (req.accepts('html')) {
            req.flash('error', error.message);
            return res.redirect('/register');
        }
        res.status(500).json({ success: false, error: error.message });
    }
};

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const usuario = await Usuario.findOne({ email });
        if (!usuario) {
            return res.status(401).json({
                success: false,
                error: 'Credenciales incorrectas'
            });
        }

        if (!usuario.verificado) {
            return res.status(401).json({
                success: false,
                error: 'Cuenta no verificada'
            });
        }

        const isValid = await usuario.compararPassword(password);
        if (!isValid) {
            return res.status(401).json({
                success: false,
                error: 'Credenciales incorrectas'
            });
        }

        const token = generarToken(usuario._id);

        res.json({
            success: true,
            token,
            usuario: {
                id: usuario._id,
                email: usuario.email,
                role: usuario.role
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

const verificarEmail = async (req, res) => {
    try {
        const { token } = req.params;

        const tokenDoc = await Token.findOne({ token, tipo: 'verificacion' });
        if (!tokenDoc) {
            return res.status(400).send(`
                <h1>Error</h1>
                <p>Token invalido o expirado</p>
                <a href="/login">Ir a Login</a>
            `);
        }

        await Usuario.findByIdAndUpdate(tokenDoc.usuarioId, { verificado: true });
        await Token.findByIdAndDelete(tokenDoc._id);

        res.send(`
            <h1>Email Verificado</h1>
            <p>Tu cuenta ha sido verificada exitosamente</p>
            <a href="/login">Ir a Login</a>
        `);
    } catch (error) {
        res.status(500).send('Error verificando email');
    }
};

const solicitarResetPassword = async (req, res) => {
    try {
        const { email } = req.body;

        const usuario = await Usuario.findOne({ email });
        if (!usuario) {
            if (req.accepts('html')) {
                req.flash('error', 'Email no registrado');
                return res.redirect('/recover');
            }
            return res.status(404).json({
                success: false,
                error: 'Email no registrado'
            });
        }

        const resetToken = usuario.crearTokenReset();
        await usuario.save({ validateBeforeSave: false });

        await enviarEmailResetPassword(email, resetToken);

        if (req.accepts('html')) {
            req.flash('success', 'Email de recuperacion enviado');
            return res.redirect('/login');
        }

        res.json({
            success: true,
            message: 'Email de recuperacion enviado'
        });
    } catch (error) {
        if (req.accepts('html')) {
            req.flash('error', error.message);
            return res.redirect('/recover');
        }
        res.status(500).json({ success: false, error: error.message });
    }
};

const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        const hashedToken = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const usuario = await Usuario.findOne({
            passwordResetToken: hashedToken,
            passwordResetTokenExpires: { $gt: Date.now() }
        });

        if (!usuario) {
            if (req.accepts('html')) {
                req.flash('error', 'Token invalido o expirado');
                return res.redirect('/recover');
            }
            return res.status(400).json({
                success: false,
                error: 'Token invalido o expirado'
            });
        }

        usuario.password = password;
        usuario.passwordResetToken = undefined;
        usuario.passwordResetTokenExpires = undefined;
        await usuario.save();

        if (req.accepts('html')) {
            req.flash('success', 'Password actualizado exitosamente');
            return res.redirect('/login');
        }

        res.json({
            success: true,
            message: 'Password actualizado exitosamente'
        });
    } catch (error) {
        if (req.accepts('html')) {
            req.flash('error', error.message);
            return res.redirect('/recover');
        }
        res.status(500).json({ success: false, error: error.message });
    }
};

const perfil = async (req, res) => {
    res.json({
        success: true,
        data: {
            id: req.user._id,
            email: req.user.email,
            verificado: req.user.verificado,
            role: req.user.role
        }
    });
};

const logout = (req, res) => {
    req.logout((err) => {
        if (err) {
            return res.status(500).json({ success: false, error: err.message });
        }
        res.redirect('/login');
    });
};

module.exports = {
    registro,
    login,
    verificarEmail,
    solicitarResetPassword,
    resetPassword,
    perfil,
    logout
};