const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const Usuario = require('../models/usuario');

describe('OAuth Authentication', () => {
    beforeAll(async () => {
        await mongoose.connect('mongodb://localhost:27017/red_bicicletas_test');
    });

    afterAll(async () => {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
    });

    beforeEach(async () => {
        await Usuario.deleteMany({});
    });

    describe('Usuario.findOneOrCreateByGoogle', () => {
        test('debe crear un nuevo usuario con perfil de Google', async () => {
            const mockProfile = {
                id: 'google123',
                displayName: 'Test User',
                emails: [{ value: 'test@gmail.com' }],
                photos: [{ value: 'https://photo.com/test.jpg' }]
            };

            const usuario = await Usuario.findOneOrCreateByGoogle(mockProfile);

            expect(usuario).toBeDefined();
            expect(usuario.email).toBe('test@gmail.com');
            expect(usuario.nombre).toBe('Test User');
            expect(usuario.proveedor).toBe('google');
            expect(usuario.proveedorId).toBe('google123');
            expect(usuario.verificado).toBe(true);
        });

        test('debe encontrar usuario existente por email', async () => {
            const usuarioExistente = await Usuario.create({
                email: 'test@gmail.com',
                password: '123456',
                nombre: 'Existing User'
            });

            const mockProfile = {
                id: 'google123',
                displayName: 'Test User',
                emails: [{ value: 'test@gmail.com' }],
                photos: [{ value: 'https://photo.com/test.jpg' }]
            };

            const usuario = await Usuario.findOneOrCreateByGoogle(mockProfile);

            expect(usuario._id.toString()).toBe(usuarioExistente._id.toString());
            expect(usuario.proveedor).toBe('google');
            expect(usuario.proveedorId).toBe('google123');
        });
    });

    describe('Usuario.findOneOrCreateByFacebook', () => {
        test('debe crear un nuevo usuario con perfil de Facebook', async () => {
            const mockProfile = {
                id: 'fb123',
                displayName: 'Test User',
                emails: [{ value: 'test@facebook.com' }],
                photos: [{ value: 'https://photo.com/fb.jpg' }]
            };

            const usuario = await Usuario.findOneOrCreateByFacebook(mockProfile);

            expect(usuario).toBeDefined();
            expect(usuario.email).toBe('test@facebook.com');
            expect(usuario.nombre).toBe('Test User');
            expect(usuario.proveedor).toBe('facebook');
            expect(usuario.proveedorId).toBe('fb123');
            expect(usuario.verificado).toBe(true);
        });

        test('debe crear usuario sin email si no hay email en perfil', async () => {
            const mockProfile = {
                id: 'fb123',
                displayName: 'Test User',
                photos: [{ value: 'https://photo.com/fb.jpg' }]
            };

            const usuario = await Usuario.findOneOrCreateByFacebook(mockProfile);

            expect(usuario).toBeUndefined();
        });
    });

    describe('Usuario.validarTokenFacebook', () => {
        test('debe validar token de Facebook', async () => {
            global.fetch = jest.fn(() =>
                Promise.resolve({
                    json: () => Promise.resolve({ id: '123', name: 'Test User' })
                })
            );

            const data = await Usuario.validarTokenFacebook('valid_token');
            expect(data.id).toBe('123');
            expect(data.name).toBe('Test User');
        });

        test('debe rechazar token invalido', async () => {
            global.fetch = jest.fn(() =>
                Promise.resolve({
                    json: () => Promise.resolve({ error: { message: 'Invalid token' } })
                })
            );

            await expect(Usuario.validarTokenFacebook('invalid_token'))
                .rejects.toThrow('Token de Facebook invalido');
        });
    });

    describe('Rutas OAuth', () => {
        test('debe redirigir a Google OAuth', async () => {
            const response = await request(app)
                .get('/auth/google')
                .expect(302);

            expect(response.header.location).toContain('accounts.google.com');
        });

        test('debe redirigir a Facebook OAuth', async () => {
            const response = await request(app)
                .get('/auth/facebook')
                .expect(302);

            expect(response.header.location).toContain('facebook.com');
        });
    });
});