const fs = require('fs');
const DB_FILE = './database.json';

let handler = async (m, { conn, text, command, usedPrefix }) => {
    // Solo funciona en chats privados, no en grupos
    if (m.isGroup) return m.reply('Este comando solo funciona en chats privados.');

    // Leer base de datos
    let db = { chatsActivos: [] };
    if (fs.existsSync(DB_FILE)) {
        try { 
            let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); 
            if(data.chatsActivos) db.chatsActivos = data.chatsActivos; 
        } catch (e) {}
    }

    // Lógica para activar
    if (command === 'activar') {
        if (!db.chatsActivos.includes(m.chat)) db.chatsActivos.push(m.chat);
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
        m.reply('🤖 *Atención al cliente ACTIVADA para este chat.*\n\nAhora el bot responderá a los mensajes de este contacto.');
    } 
    // Lógica para desactivar
    else if (command === 'desactivar') {
        db.chatsActivos = db.chatsActivos.filter(c => c !== m.chat);
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
        m.reply('🛑 *Atención al cliente DESACTIVADA para este chat.*\n\nEl bot ya no responderá aquí.');
    }
};

handler.command = /^(activar|desactivar)$/i;
handler.tags = ['herramientas'];
handler.help = ['activar', 'desactivar'];

module.exports = handler;
