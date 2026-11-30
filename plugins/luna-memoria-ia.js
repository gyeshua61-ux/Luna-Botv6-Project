const fs = require('fs');
let fetch;
try { fetch = require('node-fetch'); } catch (e) { fetch = global.fetch; }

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
        // NOTA: Quitamos el "sendPresenceUpdate" para que no se quede pegado en "escribiendo..."
        let respuesta = '';
        let memoria = leerMemoria();
        if (!memoria[m.chat]) memoria[m.chat] = [];
        let txt = (m.text || '').toLowerCase();
        const alAzar = (arr) => arr[Math.floor(Math.random() * arr.length)];

        if (yeshuaEnLinea) {
            let historialTexto = memoria[m.chat].slice(-3).map(msg => `${msg.rol}: ${msg.texto}`).join('\n');
            let instruccion = `Eres Luna, asistente de Yeshua. Historial:\n${historialTexto}\nCliente dice: "${m.text}"\nResponde breve (máx 2 líneas).`;

            try {
                // Límite de 5 segundos para que no se congele
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 5000);

                let res = await fetch(`https://api.delirius.store/ai/gpt?text=${encodeURIComponent(instruccion)}`, { signal: controller.signal });
                clearTimeout(timeoutId);
                
                let json = await res.json();
                if (json.data || json.result || json.message) {
                    respuesta = json.data || json.result || json.message;
                } else { throw new Error('Sin respuesta'); }
            } catch (e) {
                // Cerebro independiente flexible
                let respuestas = [];
                if (/hola|buenas|hey/.test(txt)) respuestas = ['¡Hola! 👋 ¿En qué te ayudo?', '¡Buenas! Soy Luna. ¿Qué necesitas?', '¡Hola! Yeshua está ocupado. ¿Te ayudo en algo?'];
                else if (/como estas|que tal/.test(txt)) respuestas = ['¡Todo bien! 😊 ¿Y tú?', '¡Excelente! Aquí ayudando. ¿Qué necesitas?', '¡Muy bien, gracias! ¿En qué te colaboro?'];
                else if (/precio|cuanto|cuesta/.test(txt)) respuestas = ['💰 Te paso precios al rato.', 'En un momento te doy los precios.', 'Ya anoté que quieres precios. ¡Pronto!'];
                else if (/queja|problema|molesto/.test(txt)) respuestas = ['Entiendo. 🙏 Lo marco como urgente.', 'Lamento eso. Yeshua lo verá pronto.', 'Ya lo anoté como prioridad para Yeshua.'];
                else respuestas = ['Anotado. Yeshua te responde al rato. 📝', 'Recibido. Le paso tu mensaje a Yeshua.', 'Ok, ya guardé tu mensaje. Yeshua te escribirá.'];
                respuesta = alAzar(respuestas);
            }
        } else {
            // MODO DESCONECTADO (Ultra rápido)
            let respuestas = [];
            if (/hola|buenas|hey/.test(txt)) respuestas = ['¡Hola! 👋 Yeshua no está, pero anoto tu mensaje.', '¡Buenas! Yeshua anda desconectado. ¿Qué necesitas?', '¡Hola! Deja tu mensaje y Yeshua lo verá.'];
            else if (/como estas|que tal/.test(txt)) respuestas = ['¡Todo bien! Yeshua no está ahora. ¿Te ayudo?', '¡Bien! Aquí cuidando el chat. ¿Qué necesitas?', '¡Excelente! Yeshua no está disponible, pero dime.'];
            else if (/precio|cuanto|cuesta/.test(txt)) respuestas = ['💰 Yeshua te da precios al conectarse.', 'Ya anoté que quieres precios.', 'En un rato Yeshua te responde con precios.'];
            else if (/queja|problema|molesto/.test(txt)) respuestas = ['Entiendo. 🙏 Marco tu queja como urgente.', 'Lamento eso. Yeshua lo verá pronto.', 'Anotado como prioridad para Yeshua.'];
            else respuestas = ['Anotado. Yeshua te responde pronto. 📝', 'Recibido. Le paso el mensaje a Yeshua.', 'Ok, ya guardé tu mensaje. Yeshua te escribirá.'];
            respuesta = alAzar(respuestas);
        }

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
