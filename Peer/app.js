
const path = require('path');
const fs = require('fs');
const express = require('express');
const app = express();
const https = require('https');
const key = fs.readFileSync('cert.key');
const cert = fs.readFileSync('cert.crt');
const { Server } = require('socket.io');
const server = https.createServer({ key, cert }, app);



const port = 3000;
const usuarios = new Map();
const ocupados = new Map();

const io = new Server(server);
app.use(express.static(path.join(__dirname, 'public')));

// Actualizar lista de usuarios y botones ocupados
function actualizarUsuarios() {
    io.emit(
        'Usuarios',
        Array.from(usuarios.entries()),
        Array.from(ocupados.keys())
    );
}

// Liberar a los dos usuarios del chat
function liberarXat(id) {
    const otro = ocupados.get(id);

    if (otro) {
        ocupados.delete(id);
        ocupados.delete(otro);

        io.to(otro).emit('fiXat');
        io.to(id).emit('fiXat');

        actualizarUsuarios();
    }
}

io.on('connection', (socket) => {
    const username = socket.handshake.auth.username;

    usuarios.set(socket.id, username);
    actualizarUsuarios();

    // Recibir una oferta para iniciar un chat
    socket.on('oferta', (mensaje) => {
        const destino = mensaje.destinatario;

        // Comprobar que el destinatario existe
        if (!usuarios.has(destino)) {
            socket.emit('usuariOcupat');
            return;
        }

        // Comprobar si alguno está ocupado
        if (ocupados.has(socket.id) || ocupados.has(destino)) {
            socket.emit('usuariOcupat');
            return;
        }

        // Marcar a los dos usuarios como ocupados
        ocupados.set(socket.id, destino);
        ocupados.set(destino, socket.id);

        actualizarUsuarios();

        // Enviar la oferta al destinatario
        io.to(destino).emit('oferta', {
            emisor: socket.id,
            nombre: username,
            datos: mensaje.datos
        });
    });

    // Reenviar la respuesta WebRTC solo a la persona de la llamada
    socket.on('respuesta', (mensaje) => {
        if (ocupados.get(socket.id) === mensaje.destinatario) {
            io.to(mensaje.destinatario).emit('respuesta', {
                emisor: socket.id,
                datos: mensaje.datos
            });
        }
    });

    socket.on('senal', (mensaje) => {

        // Comprobar que los dos usuarios siguen conectados
        // y que pertenecen al mismo chat
        if (ocupados.get(socket.id) === mensaje.destinatario) {

            io.to(mensaje.destinatario).emit('senal', {
                emisor: socket.id,
                datos: mensaje.datos
            });

        }

    });


    // Cuando uno cuelga
    socket.on('penjar', () => {
        liberarXat(socket.id);
    });

    // Si uno cierra la página
    socket.on('disconnect', () => {
        liberarXat(socket.id);

        usuarios.delete(socket.id);
        actualizarUsuarios();
    });
});

server.listen(port, () => {
    console.log('Servidor en marxa al port ' + port);
});
