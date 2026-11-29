import fs from 'fs'
import fetch from 'node-fetch'

// --- SISTEMA DE GUARDADO (Para que no se borre al reiniciar) ---
const DB_FILE = './database.json'
let db = { chatsActivos: [], chatsApagados: [], gruposActivos: [], actividad: {}, ultimaConexion: {} }

if (fs.existsSync(DB_FILE)) {
    db = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'))
} else {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

function guardar() {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2))
}

let mensajesBot = new Set()

let handler = async (m, { text, isAdmin, isOwner }) => {
  let opcion = (text || '').trim().toLowerCase()
  
  // Comando para activar/desactivar chats privados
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
  } else if (opcion === 'on' && m.isGroup) { // Comando para activar en grupos
    if (!db.gruposActivos.includes(m.chat)) db.gruposActivos.push(m.chat)
    guardar()
    await m.reply('🛡️ *Modo Guardián activado en este grupo.*')
  } else {
    let enviado = await m.reply('Usa *.autopriv on* para encender o *.autopriv off* para apagar en este chat.\nEn grupos usa *.autopriv on* para activar la moderación.')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

handler.before = async function (m, { conn, isAdmin, isOwner }) {
  if (m.key?.id && mensajesBot.has(m.key.id)) return
  if (!m.text && !m.message?.sticker) return
  if (/^[.#/!]/.test(m.text || '')) return

  // --- GUARDAR ACTIVIDAD PARA INACTIVIDAD ---
  if (m.isGroup) {
      let sender = m.sender
      db.actividad[sender] = (db.actividad[sender] || 0) + 1
      db.ultimaConexion[sender] = Date.now()
      guardar()
  }

  // --- MODERACIÓN DE GRUPOS ---
  if (m.isGroup && db.gruposActivos.includes(m.chat)) {
      // 1. Borrar Stickers (Aquí borra TODOS los stickers para evitar porno)
      if (m.message?.sticker) {
          await conn.sendMessage(m.chat, { delete: m.key })
          let warn = await conn.sendMessage(m.chat, { text: `⚠️ @${m.sender.split('@')[0]}, los stickers no están permitidos en este grupo.`, mentions: [m.sender] })
          return
      }
      
      // 2. Detectar inactividad y sacar
      let ahora = Date.now()
      let grupo = await conn.groupMetadata(m.chat)
      let participantes = grupo.participants.map(p => p.id)
      
      for (let p of participantes) {
          let ultimaVez = db.ultimaConexion[p] || ahora
          let diasInactivo = (ahora - ultimaVez) / (1000 * 60 * 60 * 24)
          
          if (diasInactivo >= 5 && diasInactivo < 6) {
              // Aviso a los 5 días
              await conn.sendMessage(m.chat, { text: `👋 @${p.split('@')[0]}, llevas 5 días sin hablar. ¡Participa o serás eliminado mañana!`, mentions: [p] })
          } else if (diasInactivo >= 6) {
              // Expulsión a los 6 días
              await conn.groupParticipantsUpdate(m.chat, [p], 'remove')
          }
      }
      return // Si es un grupo activo, no responde con IA
  }

  // --- RESPUESTAS PRIVADAS (Luna IA) ---
  if (m.isGroup) return // Si es grupo no activo, no hace nada

  let numBot = (conn.user?.id || '').split(':')[0].split('@')[0]
  let lidBot = (conn.user?.lid || '').split(':')[0].split('@')[0]
  let chatId = (m.chat || '').split('@')[0]
  let esMiChat = (chatId === numBot || (lidBot && chatId === lidBot) || m.sender === m.chat)

  let contacto = conn.contacts?.[m.chat]
  let esContactoGuardado = Boolean(contacto && contacto.name)
  let estaActivo = db.chatsActivos.includes(m.chat)
  let estaApagado = db.chatsApagados.includes(m.chat)

  // REGLA: Responde si es tu chat, O si está activo, O si es un número desconocido y no está apagado
  if (!esMiChat && !estaActivo) {
      if (estaApagado || esContactoGuardado) return
  }

  if (!esMiChat && m.fromMe) return

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    
    // --- AQUÍ CORREGIMOS TU URL DE LA API ---
    let instruccion = esMiChat
      ? `Eres Luna, la asistente de inteligencia artificial de Yeshua. Conversa con Yeshua de forma amable, divertida, natural y breve en español a lo que te dice: ${m.text}`
      : `Eres Luna, la asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`

    // Reemplaza la URL por la correcta de tu API (la que usabas en delirius.store)
    let urlAPI = `https://delirius.store/api/ai/gpt?text=${encodeURIComponent(instruccion)}` 
    let res = await fetch(urlAPI)
    let json = await res.json()
    let respuesta = json.data || json.result || '¡Hola! Aquí estoy, dime en qué te ayudo.'

    let enviado = await m.reply(respuesta)
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } catch (e) {
    let enviado = await m.reply('¡Hola! Soy el asistente de Yeshua. En este momento no puede responder personalmente, pero déjame tu mensaje y te contesta pronto.')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

handler.command = /^(autopriv)$/i
export default handler
