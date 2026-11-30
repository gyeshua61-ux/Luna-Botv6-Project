const fs = require('fs');
let fetch;
try { fetch = require('node-fetch'); } catch (e) { fetch = global.fetch; } // Por si no tienes node-fetch

const DB_FILE = './database.json';
let yeshuaEnLinea = false;

let handler = async (m, { conn, text, command, usedPrefix }) => {
    let opcion = text ? text.trim().toLowerCase() : '';
    
    if (command === 'yeshua') {
        // Control manual de si tú (Yeshua) estás en línea o no
        if (opcion === 'on') {
            yeshuaEnLinea = true;
            m.reply('✅ *Yeshua está en línea.* El asistente responderá de forma natural.');
        } else if (opcion === 'off') {
            yeshuaEnLinea = false;
            m.reply('🛑 *Yeshua está desconectado.* El asistente responderá breve y variado.');
        } else {
            m.reply(`Usa ${usedPrefix}yeshua on/off`);
        }
    }
};

handler.before = async function (m, { conn }) {
    if (m.isGroup) return false; // Solo privados
    if (m.fromMe) return false; // No responder a sí mismo
    if (!m.text) return false; // Si no hay texto, ignorar

    let chatId = m.chat.split('@')[0];
    let numBot = conn.user.id.split(':')[0].split('@')[0];
    if (chatId === numBot) return false;

    if (/^[.#/!]/.test(m.text)) return false; // Ignorar comandos

    // --- LÓGICA DE CONTACTOS Y ACTIVACIÓN ---
    let db = { chatsActivos: [] };
    if (fs.existsSync(DB_FILE)) {
        try { 
            let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); 
            if(data.chatsActivos) db.chatsActivos = data.chatsActivos; 
        } catch (e) {}
    }

    let contacto = conn.contacts[m.chat];
    let esContactoGuardado = Boolean(contacto && contacto.name && contacto.name !== chatId);
    let estaActivo = db.chatsActivos.includes(m.chat);

    // REGLA DE ORO:
    // 1. Si es un contacto guardado y NO está activo -> Ignorar.
    // 2. Si es un número desconocido -> Siempre responder.
    if (esContactoGuardado && !estaActivo) return false;

    try {
        await conn.sendPresenceUpdate('composing', m.chat);
        let respuesta = '';

        if (yeshuaEnLinea) {
            // IA Flexible (Yeshua conectado)
            let instruccion = `Eres Luna, la asistente virtual de Yeshua. Responde de forma natural, amable y breve en español a: ${m.text}`;
            try {
                let res = await fetch(`https://api.delirius.store/ai/gpt?text=${encodeURIComponent(instruccion)}`);
                let json = await res.json();
                respuesta = json.data || json.result || json.message || '¡Hola! Soy Luna. Yeshua está ocupado, ¿en qué te ayudo?';
            } catch (e) {
                respuesta = '¡Hola! Soy Luna. La red está un poco lenta, pero ya le avisé a Yeshua.';
            }
        } else {
            // Respuestas breves (Yeshua desconectado)
            let txt = (m.text || '').toLowerCase();
            if (/hola|buenas/.test(txt)) respuesta = '¡Hola! 👋 Yeshua no está disponible, pero tu mensaje quedó registrado.';
            else if (/precio|cuanto/.test(txt)) respuesta = '💰 Sobre precios, Yeshua te dará el detalle en cuanto se conecte.';
            else if (/queja|problema/.test(txt)) respuesta = 'Entiendo. 🙏 Ya marqué tu mensaje como urgente para Yeshua.';
            else respuesta = 'Hola, soy Luna. Yeshua está ocupado, pero ya recibió tu mensaje.';
        }

        // Enviar respuesta citando el mensaje del cliente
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
