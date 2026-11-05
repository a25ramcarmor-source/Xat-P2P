
let xat = document.getElementById('xat');
let usuaris = document.getElementById('usuaris');
let titulo = document.getElementById('titulo');
let botoPenjar = document.getElementById('penjar');
const localStream = document.getElementById('videoLocal');
const remoteStream = document.getElementById('videoRemot');
xat.hidden = true;
const videos = document.getElementById('videos');
const compartir_btn = document.getElementById('comp_ptn');
let allowShare = false;
if(allowShare){
    compartir_btn.textContent = 'Dejar de compartir';
    videos.style.visibility = visible;
}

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

let peer;
let usuarioSeleccionado;
let nombreOtroUsuario = '';
let stream;
let missatges = document.getElementById('missatges');
let formEnviar = document.getElementById('form_enviar');
let inputMissatge = document.getElementById('missatge');
let nomXat = document.getElementById('nom_xat');

//Boton para compartitr pantalla
compartir_btn.addEventListener('click', (c) => {
    allowShare = true;

});

// Cuando pulsamos el botón de un usuario
usuaris.addEventListener('click', async (e) => {



    if (e.target.classList.contains('btn-user')) {
        if (peer) {
            return;
        }
        usuarioSeleccionado = e.target.id;
        nombreOtroUsuario = e.target.textContent;
        nomXat.textContent = 'Xat amb ' + nombreOtroUsuario;
        botoPenjar.hidden = false;
        missatges.innerHTML = '';

        if (allowShare) {
            stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: false
            });
            localStream.srcObject(stream);
        }

        // Iniciar la conexión P2P
        peer = new SimplePeer({
            initiator: true,
            trickle: false,
            stream: stream
        });


        peer.on('signal', (data) => {
            socket.emit('oferta', {
                destinatario: usuarioSeleccionado,
                nombre: username,
                datos: data
            });
        });
        peer.on('stream', (stream) => {
            remoteStream.srcObject(stream);
        });

        peer.on('connect', () => {
            console.log('Conectado por P2P');
        });

        peer.on('data', (data) => {
            mostrarMissatge(nombreOtroUsuario + ': ' + data.toString(), 'rebut');
        });

        peer.on('error', (err) => {
            console.log(err);
        });
    }
});

// Recibir la oferta del otro usuario
socket.on('oferta', (mensaje) => {
    usuarioSeleccionado = mensaje.emisor;
    nombreOtroUsuario = mensaje.nombre;
    nomXat.textContent = 'Xat amb ' + nombreOtroUsuario;
    botoPenjar.hidden = false;
    missatges.innerHTML = '';

    peer = new SimplePeer({
        initiator: false,
        trickle: false
    });

    peer.on('signal', (data) => {
        socket.emit('respuesta', {
            destinatario: mensaje.emisor,
            datos: data
        });
    });

    peer.on('connect', () => {
        console.log('Conectado por P2P');
    });

    peer.on('data', (data) => {
        mostrarMissatge(nombreOtroUsuario + ': ' + data.toString(), 'rebut');
    });

    peer.on('error', (err) => {
        console.log(err);
    });
    peer.on('stream', (stream) => {
        remoteStream.srcObject = stream;
    });

    peer.signal(mensaje.datos);
});

// Recibir la respuesta
socket.on('respuesta', (mensaje) => {
    if (peer) {
        peer.signal(mensaje.datos);
    }
});

// Mostrar un mensaje en pantalla
function mostrarMissatge(text, tipus) {
    let missatge = document.createElement('p');

    missatge.textContent = text;
    missatge.className = tipus;

    missatges.appendChild(missatge);
    missatges.scrollTop = missatges.scrollHeight;
}

// Enviar un mensaje
formEnviar.addEventListener('submit', (e) => {
    e.preventDefault();

    let text = inputMissatge.value.trim();

    if (text !== '' && peer && peer.connected) {
        peer.send(text);

        mostrarMissatge('Yo: ' + text, 'enviat');

        inputMissatge.value = '';
    }
});


botoPenjar.addEventListener('click', () => {
    socket.emit('penjar');

    if (peer) {
        peer.destroy();
        peer = null;
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            stream = null;
            localStream.srcObject = null;
        }
    }

    botoPenjar.hidden = true;
    nomXat.textContent = 'Selecciona un usuario';
    missatges.innerHTML = '';
});

socket.on('fiXat', () => {
    if (peer) {
        peer.destroy();
        peer = null;
    }

    botoPenjar.hidden = true;
    nomXat.textContent = 'Selecciona un usuario';
    missatges.innerHTML = '';
});

socket.on('usuariOcupat', () => {
    if (peer) {
        peer.destroy();
        peer = null;
    }

    usuarioSeleccionado = null;
    nombreOtroUsuario = '';

    botoPenjar.hidden = true;
    nomXat.textContent = 'Selecciona un usuario';
    missatges.innerHTML = '';

    alert('Aquest usuari ja està en un xat.');
});

