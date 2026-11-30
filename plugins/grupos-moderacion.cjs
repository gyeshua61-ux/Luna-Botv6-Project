const fs = require('fs');
const DB_FILE = './database.json';

let db = { gruposActivos: [], actividadSemanal: {}, ultimaConexion: {} };
if (fs.existsSync(DB_FILE)) {
    try { let g = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); db = { ...db, ...g }; } catch (e) {}
}

function guardarDB() {
    try { fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2)); } catch (e) {}
}

let handler = async (m, { conn, text, command, usedPrefix }) => {
    let opcion = text ? text.trim().toLowerCase() : '';

    // Activar/desactivar modo guardián
    if (command === 'autopriv') {
        if (opcion === 'on') {
            if (!db.gruposActivos.includes(m.chat)) db.gruposActivos.push(m.chat);
            guardarDB();
            m.reply('🛡️ *Modo Guardián activado en este grupo.*');
        } else if (opcion === 'off') {
            db.gruposActivos = db.gruposActivos.filter(c => c !== m.chat);
            guardarDB();
            m.reply('🛑 *Modo Guardián desactivado.*');
        } else {
            m.reply(`Usa ${usedPrefix}autopriv on/off`);
        }
    }

    // Ver ranking del grupo
    if (command === 'ranking') {
        if (!m.isGroup) return m.reply('Solo en grupos.');
        let datos = db.actividadSemanal[m.chat] || {};
        let lista = Object.entries(datos).sort((a, b) => b[1] - a[1]).slice(0, 10);
        
        if (lista.length === 0) return m.reply('📊 Aún no hay actividad esta semana.');
        
        let textoRanking = '🏆 *RANKING SEMANAL*\n\n';
        lista.forEach(([user, puntos], i) => {
            let medalla = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
            textoRanking += `${medalla} @${user.split('@')[0]} — *${puntos}* msjs\n`;
        });
        conn.sendMessage(m.chat, { text: textoRanking, mentions: lista.map(l => l[0]) });
    }
};

// Este bloque captura los mensajes en grupos para sumar puntos y borrar stickers
handler.before = async function (m, { conn }) {
    if (m.isGroup) {
        // 1. Guardar actividad
        let sender = m.sender;
        if (!db.actividadSemanal[m.chat]) db.actividadSemanal[m.chat] = {};
        db.actividadSemanal[m.chat][sender] = (db.actividadSemanal[m.chat][sender] || 0) + 1;
        db.ultimaConexion[sender] = Date.now();
        
        // Guardado con retraso para no saturar
        if (!global.timerGuardado) {
            global.timerGuardado = setTimeout(() => { guardarDB(); global.timerGuardado = null; }, 30000);
        }

        // 2. Moderación
        if (db.gruposActivos.includes(m.chat)) {
            if (m.message?.sticker) {
                await conn.sendMessage(m.chat, { delete: m.key });
                await conn.sendMessage(m.chat, { 
                    text: `⚠️ @${m.sender.split('@')[0]}, los stickers no están permitidos.`, 
                    mentions: [m.sender] 
                });
                return true;
            }
        }
    }
    return false;
};

handler.command = /^(autopriv|ranking)$/i;
handler.tags = ['grupos'];
handler.help = ['autopriv on/off', 'ranking'];

module.exports = handler;
