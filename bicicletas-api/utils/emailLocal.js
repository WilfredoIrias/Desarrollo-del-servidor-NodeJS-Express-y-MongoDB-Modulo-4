const nodemailer = require('nodemailer');

let transporter;

const initTransporter = async () => {
    if (!transporter) {
        if (process.env.NODE_ENV === 'production') {
            transporter = nodemailer.createTransport({
                host: 'smtp.sendgrid.net',
                port: 587,
                secure: false,
                auth: {
                    user: 'apikey',
                    pass: process.env.SENDGRID_API_KEY
                }
            });
        } else {
            const testAccount = await nodemailer.createTestAccount();
            transporter = nodemailer.createTransport({
                host: 'smtp.ethereal.email',
                port: 587,
                secure: false,
                auth: {
                    user: testAccount.user,
                    pass: testAccount.pass
                }
            });
            console.log('📧 Ethereal Email:', testAccount.user);
        }
    }
    return transporter;
};

const enviarEmailBienvenidaLocal = async (email, nombre, token) => {
    const transporter = await initTransporter();
    const verificationUrl = `${process.env.APP_URL}/verify/${token}`;

    const info = await transporter.sendMail({
        from: process.env.NODE_ENV === 'production' ? process.env.SENDGRID_FROM_EMAIL : '"BikeAPI" <noreply@bikeapi.com>',
        to: email,
        subject: 'Bienvenido a BikeAPI - Verifica tu cuenta',
        html: `
            <h1>¡Bienvenido a BikeAPI!</h1>
            <p>Hola ${nombre}, gracias por registrarte.</p>
            <p>Por favor verifica tu cuenta haciendo click en el siguiente enlace:</p>
            <a href="${verificationUrl}">${verificationUrl}</a>
            <p>Este enlace expirara en 24 horas.</p>
        `
    });

    if (process.env.NODE_ENV !== 'production') {
        console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return info;
};

const enviarEmailResetPasswordLocal = async (email, token) => {
    const transporter = await initTransporter();
    const resetUrl = `${process.env.APP_URL}/reset/${token}`;

    const info = await transporter.sendMail({
        from: process.env.NODE_ENV === 'production' ? process.env.SENDGRID_FROM_EMAIL : '"BikeAPI" <noreply@bikeapi.com>',
        to: email,
        subject: 'Recuperacion de Password - BikeAPI',
        html: `
            <h1>Recuperacion de Password</h1>
            <p>Has solicitado recuperar tu password.</p>
            <p>Haz click en el siguiente enlace para crear un nuevo password:</p>
            <a href="${resetUrl}">${resetUrl}</a>
            <p>Este enlace expirara en 1 hora.</p>
        `
    });

    if (process.env.NODE_ENV !== 'production') {
        console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
    }

    return info;
};

module.exports = {
    enviarEmailBienvenidaLocal,
    enviarEmailResetPasswordLocal
};