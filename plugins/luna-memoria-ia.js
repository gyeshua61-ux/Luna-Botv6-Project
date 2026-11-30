const fs = require('fs');
let fetch;
try { fetch = require('node-fetch'); } catch (e) { fetch = global.fetch; }

const DB_FILE = './database.json';
const MEMORIA_FILE = './memoria_chats.json'; // Aquí se guarda lo que "aprende"
let yeshuaEnLinea = false;

// Función para leer la memoria
function leerMemoria() {
    if (fs.existsSync(MEMORIA_FILE)) {
        try { return JSON.parse(fs.readFileSync(MEMORIA_FILE, 'utf-8')); } catch (e) { return {}; }
    }
    return {};
}

// Función para guardar la memoria
function guardarMemoria(memoria) {
    try { fs.writeFileSync(MEMORIA_FILE, JSON.stringify(memoria, null, 2)); } catch (e) {}
}

let handler = async (m, { conn, text, command, usedPrefix }) => {
    let opcion = text ? text.trim().toLowerCase() : '';
    
    if (command === 'yeshua') {
        if (opcion === 'on') {
            yeshuaEnLinea = true;
            m.reply('✅ *Yeshua está en línea.* El asistente responderá con IA y memoria.');
        } else if (opcion === 'off') {
            yeshuaEnLinea = false;
            m.reply('🛑 *Yeshua está desconectado.* El asistente responderá breve.');
        } else {
            m.reply(`Usa ${usedPrefix}yeshua on/off`);
        }
    }
};

handler.before = async function (m, { conn }) {
    if (m.isGroup) return false;
    if (m.fromMe) return false;
    if (!m.text) return false;

    let chatId = m.chat.split('@')[0];
    let numBot = conn.user.id.split(':')[0].split('@')[0];
    if (chatId === numBot) return false;
    if (/^[.#/!]/.test(m.text)) return false;

    let db = { chatsActivos: [] };
    if (fs.existsSync(DB_FILE)) {
        try { let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); if(data.chatsActivos) db.chatsActivos = data.chatsActivos; } catch (e) {}
    }

    let contacto = conn.contacts[m.chat];
    let esContactoGuardado = Boolean(contacto && contacto.name && contacto.name !== chatId);
    let estaActivo = db.chatsActivos.includes(m.chat);

    if (esContactoGuardado && !estaActivo) return false;

    try {
        await conn.sendPresenceUpdate('composing', m.chat);
        let respuesta = '';
        let memoria = leerMemoria();

        // Si no hay memoria de este chat, la creamos
        if (!memoria[m.chat]) memoria[m.chat] = [];

        if (yeshuaEnLinea) {
            // 1. Obtenemos el historial (las últimas 5 interacciones)
            let historialTexto = memoria[m.chat].slice(-5).map(msg => `${msg.rol}: ${msg.texto}`).join('\n');

            // 2. Le pasamos el historial a la IA para que "recuerde"
            let instruccion = `Eres Luna, la asistente virtual de Yeshua. 
            Aquí está el historial de la conversación pasada con este cliente:
            ${historialTexto}
            
            El cliente acaba de decir: "${m.text}"
            Responde de forma natural, amable y breve, recordando lo que hablaron antes.`;

            try {
                let res = await fetch(`https://api.delirius.store/ai/gpt?text=${encodeURIComponent(instruccion)}`);
                let json = await res.json();
                respuesta = json.data || json.result || json.message || '¡Hola! Soy Luna.';
            } catch (e) {
                respuesta = '¡Hola! Soy Luna. La red está lenta, pero ya le avisé a Yeshua.';
            }
        } else {
            // Respuestas breves si Yeshua está desconectado
            let txt = (m.text || '').toLowerCase();
            if (/hola|buenas/.test(txt)) respuesta = '¡Hola! 👋 Yeshua no está disponible, pero tu mensaje quedó registrado.';
            else if (/precio|cuanto/.test(txt)) respuesta = '💰 Sobre precios, Yeshua te dará el detalle en cuanto se conecte.';
            else if (/queja|problema/.test(txt)) respuesta = 'Entiendo. 🙏 Ya marqué tu mensaje como urgente para Yeshua.';
            else respuesta = 'Hola, soy Luna. Yeshua está ocupado, pero ya recibió tu mensaje.';
        }

        // 3. GUARDAMOS LA CONVERSACIÓN EN LA MEMORIA
        memoria[m.chat].push({ rol: 'Cliente', texto: m.text });
        memoria[m.chat].push({ rol: 'Luna', texto: respuesta });
        
        // Mantener solo los últimos 20 mensajes para que no se llene el archivo
        if (memoria[m.chat].length > 20) memoria[m.chat] = memoria[m.chat].slice(-20);
        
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
