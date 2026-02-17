const express = require('express');
const router = express.Router();
const Bicicleta = require('../models/bicicleta');
const { autenticarJWT, verificarRole } = require('../middleware/auth');

router.get('/', autenticarJWT, async (req, res) => {
    try {
        const bicicletas = await Bicicleta.find();
        res.json({
            success: true,
            data: bicicletas,
            total: bicicletas.length
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/:id', autenticarJWT, async (req, res) => {
    try {
        const bici = await Bicicleta.findById(req.params.id);
        if (bici) {
            res.json({ success: true, data: bici });
        } else {
            res.status(404).json({
                success: false,
                error: 'Bicicleta no encontrada'
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.post('/', autenticarJWT, verificarRole('admin'), async (req, res) => {
    try {
        const { color, modelo, lat, lng } = req.body;

        if (!color || !modelo || !lat || !lng) {
            return res.status(400).json({
                success: false,
                error: 'Faltan datos requeridos (color, modelo, lat, lng)'
            });
        }

        const nuevaBici = new Bicicleta({
            color,
            modelo,
            ubicacion: [parseFloat(lat), parseFloat(lng)]
        });

        await nuevaBici.save();

        res.status(201).json({
            success: true,
            data: nuevaBici,
            message: 'Bicicleta creada exitosamente'
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/:id', autenticarJWT, verificarRole('admin'), async (req, res) => {
    try {
        const { color, modelo, lat, lng } = req.body;

        const datosActualizados = {};
        if (color) datosActualizados.color = color;
        if (modelo) datosActualizados.modelo = modelo;
        if (lat && lng) datosActualizados.ubicacion = [parseFloat(lat), parseFloat(lng)];

        const biciActualizada = await Bicicleta.findByIdAndUpdate(
            req.params.id,
            datosActualizados,
            { new: true, runValidators: true }
        );

        if (biciActualizada) {
            res.json({
                success: true,
                data: biciActualizada,
                message: 'Bicicleta actualizada exitosamente'
            });
        } else {
            res.status(404).json({
                success: false,
                error: 'Bicicleta no encontrada'
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/:id', autenticarJWT, verificarRole('admin'), async (req, res) => {
    try {
        const eliminado = await Bicicleta.findByIdAndDelete(req.params.id);

        if (eliminado) {
            res.json({
                success: true,
                message: 'Bicicleta eliminada exitosamente'
            });
        } else {
            res.status(404).json({
                success: false,
                error: 'Bicicleta no encontrada'
            });
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;