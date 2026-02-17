const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const usuarioSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, 'Email es requerido'],
        unique: true,
        lowercase: true,
        trim: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Email invalido']
    },
    password: {
        type: String,
        minlength: [6, 'Password debe tener al menos 6 caracteres']
    },
    nombre: {
        type: String,
        trim: true
    },
    foto: String,
    proveedor: {
        type: String,
        enum: ['local', 'google', 'facebook'],
        default: 'local'
    },
    proveedorId: String,
    verificado: {
        type: Boolean,
        default: false
    },
    passwordResetToken: String,
    passwordResetTokenExpires: Date,
    role: {
        type: String,
        enum: ['user', 'admin'],
        default: 'user'
    }
}, {
    timestamps: true
});

usuarioSchema.pre('save', async function (next) {
    if (!this.isModified('password') || !this.password) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

usuarioSchema.methods.compararPassword = async function (password) {
    if (!this.password) return false;
    return await bcrypt.compare(password, this.password);
};

usuarioSchema.methods.crearTokenReset = function () {
    const resetToken = crypto.randomBytes(32).toString('hex');
    this.passwordResetToken = crypto
        .createHash('sha256')
        .update(resetToken)
        .digest('hex');
    this.passwordResetTokenExpires = Date.now() + 3600000;
    return resetToken;
};

usuarioSchema.statics.findOneOrCreateByGoogle = async function (profile) {
    try {
        let usuario = await this.findOne({
            $or: [
                { email: profile.emails[0].value },
                { proveedorId: profile.id, proveedor: 'google' }
            ]
        });

        if (!usuario) {
            usuario = await this.create({
                email: profile.emails[0].value,
                nombre: profile.displayName,
                foto: profile.photos[0]?.value,
                proveedor: 'google',
                proveedorId: profile.id,
                verificado: true
            });
        } else if (!usuario.proveedorId) {
            usuario.proveedor = 'google';
            usuario.proveedorId = profile.id;
            usuario.verificado = true;
            await usuario.save();
        }

        return usuario;
    } catch (error) {
        throw error;
    }
};

usuarioSchema.statics.findOneOrCreateByFacebook = async function (profile) {
    try {
        let usuario = await this.findOne({
            $or: [
                { email: profile.emails?.[0]?.value },
                { proveedorId: profile.id, proveedor: 'facebook' }
            ]
        });

        if (!usuario && profile.emails?.[0]?.value) {
            usuario = await this.create({
                email: profile.emails[0].value,
                nombre: profile.displayName,
                foto: profile.photos?.[0]?.value,
                proveedor: 'facebook',
                proveedorId: profile.id,
                verificado: true
            });
        } else if (usuario && !usuario.proveedorId) {
            usuario.proveedor = 'facebook';
            usuario.proveedorId = profile.id;
            usuario.verificado = true;
            await usuario.save();
        }

        return usuario;
    } catch (error) {
        throw error;
    }
};

usuarioSchema.statics.validarTokenFacebook = async function (accessToken) {
    try {
        const response = await fetch(`https://graph.facebook.com/me?access_token=${accessToken}&fields=id,name,email`);
        const data = await response.json();

        if (data.error) {
            throw new Error('Token de Facebook invalido');
        }

        return data;
    } catch (error) {
        throw error;
    }
};

const Usuario = mongoose.model('Usuario', usuarioSchema);
module.exports = Usuario;