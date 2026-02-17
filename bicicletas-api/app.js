require('newrelic');
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const flash = require('connect-flash');
const passport = require('./config/passport');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const authRoutes = require('./routes/auth');
const oauthRoutes = require('./routes/oauth');
const bicicletaRoutes = require('./routes/bicicletas');
const Bicicleta = require('./models/bicicleta');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(session({
    secret: process.env.JWT_SECRET || 'mi_secreto_sesion',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000
    }
}));

app.use(flash());
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
    res.locals.user = req.user;
    res.locals.node_env = process.env.NODE_ENV;
    next();
});

const MONGODB_URI = process.env.NODE_ENV === 'production'
    ? process.env.MONGODB_URI_PROD
    : process.env.MONGODB_URI;

console.log(`📊 Conectando a MongoDB (${process.env.NODE_ENV || 'development'})`);

mongoose.connect(MONGODB_URI)
    .then(() => {
        console.log('✅ Conectado a MongoDB');
        if (process.env.NODE_ENV !== 'production') {
            inicializarDatos();
        }
    })
    .catch(err => console.error('❌ Error conectando a MongoDB:', err));

async function inicializarDatos() {
    try {
        const count = await Bicicleta.countDocuments();
        if (count === 0) {
            await Bicicleta.insertMany([
                { color: 'Rojo', modelo: 'Urbana', ubicacion: [41.3879, 2.1699] },
                { color: 'Azul', modelo: 'Montana', ubicacion: [41.3825, 2.1769] },
                { color: 'Verde', modelo: 'Plegable', ubicacion: [41.3851, 2.1734] },
                { color: 'Negro', modelo: 'Electrica', ubicacion: [41.3888, 2.1580] }
            ]);
            console.log('📦 Datos iniciales cargados en MongoDB');
        }
    } catch (error) {
        console.error('Error inicializando datos:', error);
    }
}

app.use('/', authRoutes);
app.use('/auth', oauthRoutes);
app.use('/api/bicicletas', bicicletaRoutes);

app.get('/', (req, res) => {
    const mensaje = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Bienvenido a Express - BikeAPI</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                margin: 0;
                padding: 0;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                text-align: center;
                display: flex;
                justify-content: center;
                align-items: center;
                min-height: 100vh;
            }
            .container {
                background: rgba(255, 255, 255, 0.1);
                padding: 3rem;
                border-radius: 20px;
                backdrop-filter: blur(10px);
                box-shadow: 0 20px 40px rgba(0,0,0,0.2);
                max-width: 800px;
            }
            h1 { font-size: 3.5em; margin-bottom: 20px; }
            h2 { font-size: 2em; margin-bottom: 30px; }
            .env-badge {
                background: ${process.env.NODE_ENV === 'production' ? '#28a745' : '#ffc107'};
                color: ${process.env.NODE_ENV === 'production' ? 'white' : 'black'};
                padding: 5px 15px;
                border-radius: 20px;
                display: inline-block;
                margin-bottom: 20px;
                font-size: 0.9em;
            }
            .links { margin-top: 30px; }
            .btn {
                display: inline-block;
                padding: 15px 30px;
                margin: 10px;
                background: white;
                color: #667eea;
                text-decoration: none;
                border-radius: 50px;
                font-weight: bold;
                transition: transform 0.3s;
            }
            .btn:hover {
                transform: translateY(-3px);
                box-shadow: 0 10px 20px rgba(0,0,0,0.2);
            }
            .social-login {
                margin-top: 30px;
                border-top: 1px solid rgba(255,255,255,0.2);
                padding-top: 30px;
            }
            .social-btn {
                display: inline-block;
                padding: 12px 25px;
                margin: 5px;
                background: rgba(255,255,255,0.2);
                color: white;
                text-decoration: none;
                border-radius: 25px;
                transition: background 0.3s;
            }
            .social-btn:hover {
                background: rgba(255,255,255,0.3);
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="env-badge">${process.env.NODE_ENV || 'development'}</div>
            <h1>🚲 BIKEAPI</h1>
            <h2>¡Bienvenido a Express!</h2>
            <p>Servidor funcionando correctamente</p>
            <p>Base de datos: ${process.env.NODE_ENV === 'production' ? 'MongoDB Atlas' : 'MongoDB Local'}</p>
            <p>Email: ${process.env.NODE_ENV === 'production' ? 'SendGrid' : 'Ethereal'}</p>
            <div class="links">
                ${req.user ? `
                    <span>Hola ${req.user.email}</span>
                    <a href="/dashboard" class="btn">📊 Dashboard</a>
                    <a href="/mapa" class="btn">🗺️ Ver Mapa</a>
                    <a href="/logout" class="btn">🚪 Logout</a>
                ` : `
                    <a href="/login" class="btn">🔐 Login</a>
                    <a href="/register" class="btn">📝 Registro</a>
                `}
            </div>
            <div class="social-login">
                <h3>O continúa con</h3>
                <a href="/auth/google" class="social-btn">🔴 Google</a>
                <a href="/auth/facebook" class="social-btn">🔵 Facebook</a>
            </div>
        </div>
    </body>
    </html>
    `;
    res.send(mensaje);
});

app.get('/mapa', async (req, res) => {
    try {
        const bicicletas = await Bicicleta.find();

        const mapaHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <title>Mapa de Bicicletas - Barcelona</title>
            <link rel="stylesheet" href="https://unpkg.com/leaflet@1.7.1/dist/leaflet.css" />
            <script src="https://unpkg.com/leaflet@1.7.1/dist/leaflet.js"></script>
            <style>
                * { margin: 0; padding: 0; box-sizing: border-box; }
                body { font-family: Arial, sans-serif; }
                #header {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    padding: 20px;
                    text-align: center;
                }
                #map { height: calc(100vh - 120px); width: 100%; }
                .info {
                    background: rgba(0,0,0,0.1);
                    padding: 5px 15px;
                    border-radius: 20px;
                    display: inline-block;
                    margin-top: 10px;
                }
                .nav-link {
                    color: white;
                    margin: 0 10px;
                }
            </style>
        </head>
        <body>
            <div id="header">
                <h1>🗺️ Bicicletas Disponibles - Barcelona</h1>
                <div class="info">Total: ${bicicletas.length} bicicletas</div>
                <div style="margin-top: 10px;">
                    <a href="/" class="nav-link">🏠 Inicio</a>
                    ${req.user ? `<a href="/dashboard" class="nav-link">📊 Dashboard</a>` : ''}
                </div>
            </div>
            <div id="map"></div>

            <script>
                const map = L.map('map').setView([41.3851, 2.1734], 15);
                
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '© OpenStreetMap contributors'
                }).addTo(map);

                const bikeIcon = L.icon({
                    iconUrl: 'https://cdn-icons-png.flaticon.com/512/2972/2972185.png',
                    iconSize: [40, 40],
                    iconAnchor: [20, 40],
                    popupAnchor: [0, -40]
                });

                const centerIcon = L.icon({
                    iconUrl: 'https://cdn-icons-png.flaticon.com/512/684/684908.png',
                    iconSize: [30, 30],
                    iconAnchor: [15, 30],
                    popupAnchor: [0, -30]
                });

                L.marker([41.3851, 2.1734], {icon: centerIcon})
                    .addTo(map)
                    .bindPopup('<b>Centro de Barcelona</b><br>Plaça Catalunya');

                const bicicletas = ${JSON.stringify(bicicletas)};

                bicicletas.forEach(bici => {
                    const marker = L.marker(bici.ubicacion, {icon: bikeIcon}).addTo(map);
                    marker.bindPopup(\`
                        <b>🚲 Bicicleta</b><br>
                        ID: \${bici._id.substring(0,8)}...<br>
                        Color: \${bici.color}<br>
                        Modelo: \${bici.modelo}<br>
                    \`);
                });

                L.circle([41.3851, 2.1734], {
                    color: '#667eea',
                    fillColor: '#764ba2',
                    fillOpacity: 0.1,
                    radius: 500
                }).addTo(map).bindTooltip('Zona Centro');
            </script>
        </body>
        </html>
        `;

        res.send(mapaHTML);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        timestamp: new Date(),
        environment: process.env.NODE_ENV,
        mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        uptime: process.uptime()
    });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log('\n=================================');
        console.log('🚲 SERVIDOR INICIADO CORRECTAMENTE');
        console.log('=================================');
        console.log(`📍 URL Local: http://localhost:${PORT}`);
        console.log(`🌍 Entorno: ${process.env.NODE_ENV || 'development'}`);
        console.log(`🗺️  Mapa: http://localhost:${PORT}/mapa`);
        console.log(`📡 API: http://localhost:${PORT}/api/bicicletas`);
        console.log(`📊 MongoDB: ${process.env.NODE_ENV === 'production' ? 'Atlas' : 'Local'}`);
        console.log(`📧 Email: ${process.env.NODE_ENV === 'production' ? 'SendGrid' : 'Ethereal'}`);
        console.log(`📈 Monitoreo: New Relic`);
        console.log('=================================\n');
    });
}

module.exports = app;