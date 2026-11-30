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
    
    // --- LÓGICA PARA YESHUA (IA) ---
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

    // --- LÓGICA PARA ACTIVAR/DESACTIVAR ---
    if (command === 'activar') {
        let db = { chatsActivos: [] };
        if (fs.existsSync(DB_FILE)) {
            try { let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); if(data.chatsActivos) db.chatsActivos = data.chatsActivos; } catch (e) {}
        }
        if (!db.chatsActivos.includes(m.chat)) db.chatsActivos.push(m.chat);
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
        m.reply('🤖 *Atención al cliente ACTIVADA para este chat.*\n\nAhora el bot responderá a los mensajes de este contacto.');
    }
    
    if (command === 'desactivar') {
        let db = { chatsActivos: [] };
        if (fs.existsSync(DB_FILE)) {
            try { let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); if(data.chatsActivos) db.chatsActivos = data.chatsActivos; } catch (e) {}
        }
        db.chatsActivos = db.chatsActivos.filter(c => c !== m.chat);
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
        m.reply('🛑 *Atención al cliente DESACTIVADA para este chat.*\n\nEl bot ya no responderá aquí.');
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
        const alAzar = (arr) => arr[Math.floor(Math.random() * arr.length)];

        let respuestas = [];
        if (/hola|buenas|hey|saludos/.test(txt)) {
            respuestas = ['¡Hola! 👋 Soy Luna. ¿En qué te ayudo?', '¡Buenas! ¿Qué necesitas?'];
        } else if (/como estas|que tal/.test(txt)) {
            respuestas = ['¡Todo bien! 😊 ¿Y tú?', '¡Excelente! ¿En qué te colaboro?'];
        } else if (/precio|cuanto|cuesta/.test(txt)) {
            respuestas = ['💰 Te paso precios al rato.', 'Ya anoté que quieres precios.'];
        } else if (/queja|problema|molesto/.test(txt)) {
            respuestas = ['Entiendo. 🙏 Lo marco como urgente.', 'Lamento eso. Yeshua lo verá pronto.'];
        } else {
            respuestas = ['Anotado. Yeshua te responde pronto. 📝', 'Recibido. Le paso tu mensaje.'];
        }
        
        respuesta = alAzar(respuestas);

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

handler.command = /^(yeshua|activar|desactivar)$/i;
handler.tags = ['herramientas'];
handler.help = ['yeshua on/off', 'activar', 'desactivar'];

module.exports = handler;
