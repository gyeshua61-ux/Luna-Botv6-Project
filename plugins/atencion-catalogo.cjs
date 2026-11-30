const fs = require('fs');

const CATALOGO_FILE = './catalogo.json';
let catalogo = {
  "camisa": { nombre: "Camisa deportiva", precio: "15$", link: "https://tu-tienda.com/camisa", descripcion: "Camisa transpirable." }
};

if (fs.existsSync(CATALOGO_FILE)) {
    try { catalogo = JSON.parse(fs.readFileSync(CATALOGO_FILE, 'utf-8')); } catch (e) {}
}

function guardarCatalogo() {
    try { fs.writeFileSync(CATALOGO_FILE, JSON.stringify(catalogo, null, 2)); } catch (e) {}
}

let handler = async (m, { conn, text, command, usedPrefix }) => {
    if (command === 'catalogo') {
        let lista = Object.keys(catalogo).map(p => `• *${p}* → ${catalogo[p].precio}`).join('\n');
        if (!lista) return m.reply('🛒 El catálogo está vacío.');
        m.reply(`🛒 *CATÁLOGO DISPONIBLE*\n\n${lista}\n\nEscribe *.precio nombre* para ver detalles.`);
    }

    if (command === 'precio') {
        let producto = text ? text.trim().toLowerCase() : '';
        if (!producto) return m.reply(`Uso: ${usedPrefix}precio camisa`);
        let item = catalogo[producto];
        if (!item) return m.reply(`❌ No tengo registrado *${producto}*.`);
        m.reply(`🛍️ *${item.nombre}*\n💰 Precio: ${item.precio}\n📝 ${item.descripcion}\n🔗 Link: ${item.link}`);
    }

    if (command === 'link') {
        let producto = text ? text.trim().toLowerCase() : '';
        if (!producto) return m.reply(`Uso: ${usedPrefix}link camisa`);
        let item = catalogo[producto];
        if (!item) return m.reply(`❌ No tengo registrado *${producto}*.`);
        m.reply(`🔗 *${item.nombre}*\n${item.link}`);
    }

    // Para agregar productos: .agregar nombre | precio | link | descripcion
    if (command === 'agregar') {
        let partes = text ? text.split('|').map(p => p.trim()) : [];
        if (partes.length < 3) return m.reply(`Uso: ${usedPrefix}agregar camiseta | 20$ | https://... | descripción`);
        let [nombre, precio, link, descripcion = ''] = partes;
        catalogo[nombre.toLowerCase()] = { nombre, precio, link, descripcion };
        guardarCatalogo();
        m.reply(`✅ Producto *${nombre}* agregado al catálogo.`);
    }
};

handler.command = /^(catalogo|precio|link|agregar)$/i;
handler.tags = ['herramientas'];
handler.help = ['catalogo', 'precio', 'link', 'agregar'];

module.exports = handler;
