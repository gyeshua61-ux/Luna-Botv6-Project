import fs from 'fs'
import fetch from 'node-fetch'

// --- SISTEMA DE GUARDADO ---
const DB_FILE = './database.json'
let db = { chatsActivos: [], chatsApagados: [], gruposActivos: [], actividad: {}, ultimaConexion: {} }

if (fs.existsSync(DB_FILE)) {
    try {
        let dbGuardada = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'))
        db = { ...db, ...dbGuardada }
    } catch (e) {
        console.log('Error leyendo la base de datos, creando una nueva...')
    }
}
fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))

function guardar() {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

let mensajesBot = new Set()

let handler = async (m, { text }) => {
  let opcion = (text || '').trim().toLowerCase()
  
  if (opcion === 'on') {
    if (!db.chatsActivos.includes(m.chat)) db.chatsActivos.push(m.chat)
    db.chatsApagados = db.chatsApagados.filter(c => c !== m.chat)
    guardar()
    let enviado = await m.reply('🤖 *Luna IA activada para este chat.*')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } else if (opcion === 'off') {
    db.chatsActivos = db.chatsActivos.filter(c => c !== m.chat)
    if (!db.chatsApagados.includes(m.chat)) db.chatsApagados.push(m.chat)
    guardar()
    let enviado = await m.reply('🛑 *Luna IA desactivada en este chat.*')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } else if (opcion === 'on' && m.isGroup) {
    if (!db.gruposActivos) db.gruposActivos = [];
    if (!db.gruposActivos.includes(m.chat)) db.gruposActivos.push(m.chat)
    guardar()
    await m.reply('🛡️ *Modo Guardián activado en este grupo.*')
  } else {
    let enviado = await m.reply('Usa *.autopriv on* para encender o *.autopriv off* para apagar en este chat.\nEn grupos usa *.autopriv on* para activar la moderación.')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

handler.before = async function (m, { conn }) {
  if (m.key?.id && mensajesBot.has(m.key.id)) return
  if (!m.text && !m.message?.sticker) return
  if (/^[.#/!]/.test(m.text || '')) return

  // --- GUARDAR ACTIVIDAD ---
  if (m.isGroup) {
      let sender = m.sender
      db.actividad[sender] = (db.actividad[sender] || 0) + 1
      db.ultimaConexion[sender] = Date.now()
      guardar()
  }

  // --- MODERACIÓN DE GRUPOS ---
  if (m.isGroup && db.gruposActivos.includes(m.chat)) {
      if (m.message?.sticker) {
          await conn.sendMessage(m.chat, { delete: m.key })
          await conn.sendMessage(m.chat, { text: `⚠️ @${m.sender.split('@')[0]}, los stickers no están permitidos en este grupo.`, mentions: [m.sender] })
          return
      }
      
      let ahora = Date.now()
      let grupo = await conn.groupMetadata(m.chat)
      let participantes = grupo.participants.map(p => p.id)
      
      for (let p of participantes) {
          let ultimaVez = db.ultimaConexion[p] || ahora
          let diasInactivo = (ahora - ultimaVez) / (1000 * 60 * 60 * 24)
          
          if (diasInactivo >= 5 && diasInactivo < 6) {
              await conn.sendMessage(m.chat, { text: `👋 @${p.split('@')[0]}, llevas 5 días sin hablar. ¡Participa o serás eliminado mañana!`, mentions: [p] })
          } else if (diasInactivo >= 6) {
              await conn.groupParticipantsUpdate(m.chat, [p], 'remove')
          }
      }
      return 
  }

  // --- RESPUESTAS PRIVADAS (Luna IA) ---
  if (m.isGroup) return 

  let numBot = (conn.user?.id || '').split(':')[0].split('@')[0]
  let lidBot = (conn.user?.lid || '').split(':')[0].split('@')[0]
  let chatId = (m.chat || '').split('@')[0]
  
  let esMiChat = (chatId === numBot || (lidBot && chatId === lidBot) || m.sender === m.chat || m.fromMe)

  let contacto = conn.contacts?.[m.chat]
  let esContactoGuardado = Boolean(contacto && contacto.name)
  let estaActivo = db.chatsActivos.includes(m.chat)
  let estaApagado = db.chatsApagados.includes(m.chat)

  if (!esMiChat) {
      if (estaApagado) return
      if (esContactoGuardado && !estaActivo) return
  }

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    
    let instruccion = esMiChat
      ? `Eres Luna, la asistente de inteligencia artificial de Yeshua. Conversa con Yeshua de forma amable, divertida, natural y breve en español a lo que te dice: ${m.text}`
      : `Eres Luna, la asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`

    let urlAPI = `https://api.delirius.store/ai/gpt?text=${encodeURIComponent(instruccion)}` 
    
    // TEMPORIZADOR DE SEGURIDAD (Si la IA tarda más de 15 seg, se cancela)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    let res = await fetch(urlAPI, { signal: controller.signal })
    clearTimeout(timeoutId)

    let json = await res.json()
    let respuesta = json.data || json.result || json.message || '¡Hola! Aquí estoy, dime en qué te ayudo.'

    let enviado = await m.reply(respuesta)
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
    
  } catch (e) {
    console.error("Error en la IA:", e)
    let enviado = await m.reply('¡Hola! Soy Luna. En este momento la red está un poco lenta, pero ya le avisé a Yeshua que le escribiste. 🙌')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

handler.command = /^(autopriv)$/i
export default handler
