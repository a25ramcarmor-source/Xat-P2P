
let xat = document.getElementById('xat');
let usuaris = document.getElementById('usuaris');
let botoPenjar = document.getElementById('penjar');
let compartir_btn = document.getElementById('comp_ptn');

const localStream = document.getElementById('videoLocal');
const remoteStream = document.getElementById('videoRemot');
const videos = document.getElementById('videos');

let missatges = document.getElementById('missatges');
let formEnviar = document.getElementById('form_enviar');
let inputMissatge = document.getElementById('missatge');
let nomXat = document.getElementById('nom_xat');

xat.hidden = true;
videos.style.visibility = 'hidden';
compartir_btn.disabled = true;

let username = '';

while (!username || username.trim() === '' || username.length > 20) {
    username = prompt('Introdueix el teu nom');

    if (username === null) {
        username = 'invitat';
        break;
    }

    username = username.trim();
}

xat.hidden = false;

const socket = io({
    auth: {
        username: username
    }
});

let peer;
let usuarioSeleccionado;
let nombreOtroUsuario = '';
let stream = null;


// Pintar los usuarios conectados
socket.on('Usuarios', (listadeusuarios, ocupadosIds) => {

    usuaris.querySelectorAll('.btn-user').forEach(boton => boton.remove());

    listadeusuarios.forEach(([id, nom]) => {

        if (id !== socket.id) {

            const boton = document.createElement('button');

            boton.id = id;
            boton.className = 'btn-user';
            boton.textContent = nom;

            if (ocupadosIds.includes(id)) {
                boton.disabled = true;
                boton.textContent = nom + ' (ocupat)';
            }

            usuaris.appendChild(boton);
        }
    });
});


// Crear y configurar el Peer
function crearPeer(initiator) {

    peer = new SimplePeer({
        initiator: initiator,
        trickle: false
    });

    // Controlar las señales de WebRTC
    let primeraSenal = true;

    peer.on('signal', (data) => {

        if (primeraSenal) {

            primeraSenal = false;

            if (initiator) {

                // Primera oferta
                socket.emit('oferta', {
                    destinatario: usuarioSeleccionado,
                    nombre: username,
                    datos: data
                });

            } else {

                // Primera respuesta
                socket.emit('respuesta', {
                    destinatario: usuarioSeleccionado,
                    datos: data
                });
            }

        } else {

            // Nuevas señales para renegociar la conexión
            socket.emit('senal', {
                destinatario: usuarioSeleccionado,
                datos: data
            });
        }
    });


    // Recibir pantalla del otro usuario
    peer.on('stream', (mediaStream) => {

        remoteStream.srcObject = mediaStream;
        videos.style.visibility = 'visible';

        remoteStream.play().catch(err => console.log(err));

        // Detectar cuando termina el vídeo recibido
        mediaStream.getTracks().forEach(track => {

            track.addEventListener('ended', () => {

                if (mediaStream.getTracks().every(t => t.readyState === 'ended')) {
                    remoteStream.srcObject = null;
                }

            });

        });

    });


    peer.on('connect', () => {

        console.log('Conectado por P2P');

        compartir_btn.disabled = false;

    });


    peer.on('data', (data) => {

        mostrarMissatge(nombreOtroUsuario + ': ' + data.toString(), 'rebut');

    });


    peer.on('error', (err) => {

        console.log(err);

    });

}


// Seleccionar un usuario e iniciar el chat
usuaris.addEventListener('click', (e) => {

    if (e.target.classList.contains('btn-user')) {

        if (peer) {
            return;
        }

        usuarioSeleccionado = e.target.id;
        nombreOtroUsuario = e.target.textContent;

        nomXat.textContent = 'Xat amb ' + nombreOtroUsuario;
        botoPenjar.hidden = false;
        missatges.innerHTML = '';

        crearPeer(true);

    }

});


// Recibir la primera oferta
socket.on('oferta', (mensaje) => {

    usuarioSeleccionado = mensaje.emisor;
    nombreOtroUsuario = mensaje.nombre;

    nomXat.textContent = 'Xat amb ' + nombreOtroUsuario;
    botoPenjar.hidden = false;
    missatges.innerHTML = '';

    crearPeer(false);

    peer.signal(mensaje.datos);

});


// Recibir la primera respuesta
socket.on('respuesta', (mensaje) => {

    if (peer) {
        peer.signal(mensaje.datos);
    }

});


// Recibir nuevas señales de renegociación
socket.on('senal', (mensaje) => {

    if (peer) {
        peer.signal(mensaje.datos);
    }

});


// Compartir pantalla
compartir_btn.addEventListener('click', async () => {

    // Si no hay conexión, no podemos compartir
    if (!peer || !peer.connected) {
        return;
    }

    // Si ya estamos compartiendo, detenemos la pantalla
    if (stream) {

        detenerCompartir();
        return;

    }

    try {

        stream = await navigator.mediaDevices.getDisplayMedia({
            video: true,
            audio: false
        });

        localStream.srcObject = stream;
        videos.style.visibility = 'visible';

        // Añadir la pantalla a la conexión P2P
        peer.addStream(stream);

        compartir_btn.textContent = 'Dejar de compartir';

        // Detectar cuando el usuario detiene la pantalla
        stream.getVideoTracks()[0].addEventListener('ended', () => {

            detenerCompartir();

        });

    } catch (err) {

        console.log('Error al compartir pantalla:', err);

    }

});


// Detener la pantalla sin cerrar el chat
function detenerCompartir() {

    if (!stream) {
        return;
    }

    let streamActual = stream;

    stream = null;

    // Eliminar la pantalla de la conexión P2P
    if (peer) {
        peer.removeStream(streamActual);
    }

    // Detener la captura
    streamActual.getTracks().forEach(track => track.stop());

    localStream.srcObject = null;

    compartir_btn.textContent = 'Compartir pantalla';

}


// Mostrar mensajes
function mostrarMissatge(text, tipus) {

    let missatge = document.createElement('p');

    missatge.textContent = text;
    missatge.className = tipus;

    missatges.appendChild(missatge);
    missatges.scrollTop = missatges.scrollHeight;

}


// Enviar mensajes
formEnviar.addEventListener('submit', (e) => {

    e.preventDefault();

    let text = inputMissatge.value.trim();

    if (text !== '' && peer && peer.connected) {

        peer.send(text);

        mostrarMissatge('Yo: ' + text, 'enviat');

        inputMissatge.value = '';

    }

});


// Limpiar la llamada
function limpiarLlamada() {

    if (stream) {

        let streamActual = stream;
        stream = null;

        streamActual.getTracks().forEach(track => track.stop());

    }

    if (peer) {

        peer.destroy();
        peer = null;

    }

    localStream.srcObject = null;
    remoteStream.srcObject = null;

    videos.style.visibility = 'hidden';

    compartir_btn.textContent = 'Compartir pantalla';
    compartir_btn.disabled = true;

    botoPenjar.hidden = true;

    nomXat.textContent = 'Selecciona un usuario';
    missatges.innerHTML = '';

    usuarioSeleccionado = null;
    nombreOtroUsuario = '';

}


// Colgar llamada
botoPenjar.addEventListener('click', () => {

    socket.emit('penjar');

    limpiarLlamada();

});


// El otro usuario ha colgado
socket.on('fiXat', () => {

    limpiarLlamada();

});


// Usuario ocupado
socket.on('usuariOcupat', () => {

    limpiarLlamada();

    alert('Aquest usuari ja està en un xat.');

});
