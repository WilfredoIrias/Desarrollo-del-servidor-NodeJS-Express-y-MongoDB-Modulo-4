const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { autenticarJWT, autenticarLocal, verificarSesion } = require('../middleware/auth');

router.get('/login', (req, res) => {
    res.render('login', { error: req.flash('error'), success: req.flash('success') });
});

router.get('/register', (req, res) => {
    res.render('register', { error: req.flash('error') });
});

router.get('/recover', (req, res) => {
    res.render('recover', { error: req.flash('error'), success: req.flash('success') });
});

router.get('/reset/:token', (req, res) => {
    res.render('reset', { token: req.params.token, error: req.flash('error') });
});

router.get('/dashboard', verificarSesion, (req, res) => {
    res.render('dashboard', { usuario: req.user });
});

router.post('/api/auth/register', authController.registro);
router.post('/api/auth/login', authController.login);
router.get('/verify/:token', authController.verificarEmail);
router.post('/api/auth/recover', authController.solicitarResetPassword);
router.post('/api/auth/reset/:token', authController.resetPassword);
router.get('/api/auth/perfil', autenticarJWT, authController.perfil);
router.get('/logout', authController.logout);

module.exports = router;