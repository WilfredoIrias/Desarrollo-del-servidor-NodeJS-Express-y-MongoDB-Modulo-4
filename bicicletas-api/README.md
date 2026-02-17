# BikeAPI - Proyecto Completo

API RESTful para gestion de bicicletas compartidas con autenticacion OAuth, mapas interactivos y despliegue en Heroku.

## 🚀 CARACTERISTICAS

- ✅ Autenticacion local con Passport.js
- ✅ OAuth con Google y Facebook
- ✅ JWT para API REST
- ✅ MongoDB con Mongoose
- ✅ Mapas interactivos con Leaflet
- ✅ Envio de emails (Ethereal/SendGrid)
- ✅ Tests con Jest
- ✅ Monitoreo con New Relic
- ✅ Despliegue en Heroku

## 📦 INSTALACION LOCAL

```bash
# Clonar repositorio
git clone https://bitbucket.org/tu-usuario/bicicletas-api.git
cd bicicletas-api

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales

# Iniciar en desarrollo
npm run devstart

# Ejecutar tests
npm test