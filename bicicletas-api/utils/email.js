const sgMail = require('@sendgrid/mail');

if (process.env.NODE_ENV === 'production') {
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);
}

const enviarEmailBienvenida = async (email, nombre, token) => {
    const verificationUrl = `${process.env.APP_URL}/verify/${token}`;

    const msg = {
        to: email,
        from: process.env.SENDGRID_FROM_EMAIL,
        subject: 'Bienvenido a BikeAPI - Verifica tu cuenta',
        html: `
            <h1>¡Bienvenido a BikeAPI!</h1>
            <p>Hola ${nombre}, gracias por registrarte.</p>
            <p>Por favor verifica tu cuenta haciendo click en el siguiente enlace:</p>
            <a href="${verificationUrl}">${verificationUrl}</a>
            <p>Este enlace expirara en 24 horas.</p>
            <p>Si no creaste esta cuenta, ignora este email.</p>
        `
    };

    if (process.env.NODE_ENV === 'production') {
        await sgMail.send(msg);
    } else {
        console.log('📧 Email de bienvenida:', msg);
    }
};

const enviarEmailResetPassword = async (email, token) => {
    const resetUrl = `${process.env.APP_URL}/reset/${token}`;

    const msg = {
        to: email,
        from: process.env.SENDGRID_FROM_EMAIL,
        subject: 'Recuperacion de Password - BikeAPI',
        html: `
            <h1>Recuperacion de Password</h1>
            <p>Has solicitado recuperar tu password.</p>
            <p>Haz click en el siguiente enlace para crear un nuevo password:</p>
            <a href="${resetUrl}">${resetUrl}</a>
            <p>Este enlace expirara en 1 hora.</p>
            <p>Si no solicitaste esto, ignora este email.</p>
        `
    };

    if (process.env.NODE_ENV === 'production') {
        await sgMail.send(msg);
    } else {
        console.log('📧 Email de recuperacion:', msg);
    }
};

module.exports = {
    enviarEmailBienvenida,
    enviarEmailResetPassword
};