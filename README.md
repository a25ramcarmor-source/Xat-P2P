Markdown
# Xat P2P amb senyalització Socket.IO i HTTPS

Servidor de senyalització en **Node.js**, **Express** i **Socket.IO** sobre **HTTPS** per establir connexions **P2P** (WebRTC) 1 a 1 entre usuaris, amb control d'usuaris connectats i estat d'ocupat.

* **Versió desplegada:** `http://a25ramcarmor.daw.inspedralbes.cat:10107/` — aquesta versió desplegada correspon **únicament al xat P2P**.
* **Com provar-ho:** Cal obrir **més de dues pestanyes** del navegador per connectar diferents usuaris i comprovar la comunicació i els estats de connexió/ocupat.

## Característiques principals
* **Servidor HTTPS:** Carrega `cert.key` i `cert.crt` amb el mòdul `https` i serveix el client estàtic des de `public/` amb `express.static`.
* **Gestió d'usuaris i disponibilitat:** Registra els usuaris connectats (`socket.handshake.auth.username`) amb `usuarios` (`Map`) i controla les parelles actives amb `ocupados` (`Map`).
* **Senyalització P2P (WebRTC):** Reenvia de manera privada `oferta`, `respuesta` i `senal` (ICE/SDP) únicament entre els dos usuaris vinculats en un xat actiu.
* **Finalització i neteja:** Allibera tots dos usuaris (`liberarXat`) i notifica `fiXat` quan un usuari penja (`penjar`) o es desconnecta (`disconnect`).

## Esdeveniments Socket.IO
* **Emesos pel servidor:** `Usuarios`, `usuariOcupat`, `oferta`, `respuesta`, `senal`, `fiXat`.
* **Escoltats pel servidor:** `connection`, `oferta`, `respuesta`, `senal`, `penjar`, `disconnect`.

## Requisits i execució
1. Col·loca els certificats SSL/TLS `cert.key` i `cert.crt` a l'arrel del projecte i els fitxers del client dins de `public/`.
2. Instal·la les dependències:
   ```bash
   npm install express socket.io
## Inicia el servidor (escolta al port 3000):

```bash
  node server.js
