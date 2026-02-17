const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema({
    usuarioId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    token: {
        type: String,
        required: true
    },
    tipo: {
        type: String,
        enum: ['verificacion', 'reset'],
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: 86400 // 24 horas
    }
});

const Token = mongoose.model('Token', tokenSchema);
module.exports = Token;