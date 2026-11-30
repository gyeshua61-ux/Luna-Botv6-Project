const fs = require('fs');
const DB_FILE = './database.json';
const MEMORIA_FILE = './memoria_chats.json';
let yeshuaEnLinea = false;

function leerMemoria() {
    if (fs.existsSync(MEMORIA_FILE)) {
        try { return JSON.parse(fs.readFileSync(MEMORIA_FILE, 'utf-8')); } catch (e) { return {}; }
    }
    return {};
}

function guardarMemoria(memoria) {
    try { fs.writeFileSync(MEMORIA_FILE, JSON.stringify(memoria, null, 2)); } catch (e) {}
}

let handler = async (m, { conn, text, command, usedPrefix }) => {
    let opcion = text ? text.trim().toLowerCase() : '';
    if (command === 'yeshua') {
        if (opcion === 'on') {
            yeshuaEnLinea = true;
            m.reply('✅ *Yeshua en línea.* IA activada.');
        } else if (opcion === 'off') {
            yeshuaEnLinea = false;
            m.reply('🛑 *Yeshua desconectado.* Modo rápido activado.');
        } else {
            m.reply(`Usa ${usedPrefix}yeshua on/off`);
        }
    }
};

handler.before = async function (m, { conn }) {
    if (m.isGroup || m.fromMe || !m.text) return false;

    let chatId = m.chat.split('@')[0];
    let numBot = conn.user.id.split(':')[0].split('@')[0];
    if (chatId === numBot || /^[.#/!]/.test(m.text)) return false;

    let db = { chatsActivos: [] };
    if (fs.existsSync(DB_FILE)) {
        try { let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); if(data.chatsActivos) db.chatsActivos = data.chatsActivos; } catch (e) {}
    }

    let contacto = conn.contacts[m.chat];
    let esContactoGuardado = Boolean(contacto && contacto.name && contacto.name !== chatId);
    let estaActivo = db.chatsActivos.includes(m.chat);

    if (esContactoGuardado && !estaActivo) return false;

    try {
        let respuesta = '';
        let memoria = leerMemoria();
        if (!memoria[m.chat]) memoria[m.chat] = [];
        let txt = (m.text || '').toLowerCase();
        
        // Función para elegir al azar
        const alAzar = (arr) => arr[Math.floor(Math.random() * arr.length)];

        // CEREBRO INDEPENDIENTE (Sin internet, sin "red lenta")
        let respuestas = [];
        
        if (/hola|buenas|hey|saludos/.test(txt)) {
            respuestas = [
                '¡Hola! 👋 Soy Luna. Yeshua no está, pero anoté tu mensaje.',
                '¡Buenas! Soy Luna. ¿En qué te puedo ayudar?',
                '¡Hola! Deja tu mensaje y Yeshua lo verá pronto.'
            ];
        } else if (/como estas|como andas|que tal|todo bien/.test(txt)) {
            respuestas = [
                '¡Todo bien! 😊 ¿Y tú? Yeshua no está ahora.',
                '¡Excelente! Aquí cuidando el chat. ¿Qué necesitas?',
                '¡Muy bien, gracias! Yeshua no está disponible, pero dime.'
            ];
        } else if (/precio|cuanto|cuesta|tarifa/.test(txt)) {
            respuestas = [
                '💰 Yeshua te da los precios al conectarse.',
                'Ya anoté que quieres precios. ¡Pronto te responde!',
                'En un rato Yeshua te responde con los precios.'
            ];
        } else if (/queja|problema|molesto|estafa|reclamo/.test(txt)) {
            respuestas = [
                'Entiendo. 🙏 Marco tu queja como urgente.',
                'Lamento eso. Yeshua lo verá apenas se conecte.',
                'Anotado como prioridad alta para Yeshua.'
            ];
        } else {
            // Si escribe cualquier otra cosa (mensaje aleatorio)
            respuestas = [
                'Anotado. Yeshua te responde pronto. 📝',
                'Recibido. Le paso el mensaje a Yeshua.',
                'Ok, ya guardé tu mensaje. Yeshua te escribirá.',
                'Entendido. Ya tiene tu mensaje. 🙌'
            ];
        }
        
        // Seleccionar una respuesta aleatoria
        respuesta = alAzar(respuestas);

        // Guardar en memoria
        memoria[m.chat].push({ rol: 'Cliente', texto: m.text });
        memoria[m.chat].push({ rol: 'Luna', texto: respuesta });
        if (memoria[m.chat].length > 15) memoria[m.chat] = memoria[m.chat].slice(-15);
        guardarMemoria(memoria);

        await conn.sendMessage(m.chat, { text: respuesta }, { quoted: m });
    } catch (e) {
        console.log(e);
    }
    return false;
};

handler.command = /^(yeshua)$/i;
handler.tags = ['herramientas'];
handler.help = ['yeshua on/off'];

module.exports = handler;
