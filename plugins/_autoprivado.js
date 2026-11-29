let chatsActivos = new Set()
let chatsApagados = new Set()
let mensajesBot = new Set()

let handler = async (m, { text }) => {
  let opcion = (text || '').trim().toLowerCase()
  if (opcion === 'on') {
    chatsActivos.add(m.chat)
    chatsApagados.delete(m.chat)
    let enviado = await m.reply('🤖 *Luna IA activada para este chat.*')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } else if (opcion === 'off') {
    chatsActivos.delete(m.chat)
    chatsApagados.add(m.chat)
    let enviado = await m.reply('🛑 *Luna IA desactivada en este chat.*')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } else {
    let enviado = await m.reply('Usa *.autopriv on* para encender o *.autopriv off* para apagar en este chat.')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

handler.before = async function (m, { conn }) {
  if (m.key?.id && mensajesBot.has(m.key.id)) return
  if (m.isGroup || !m.text) return
  if (/^[.#/!]/.test(m.text)) return
  if (chatsApagados.has(m.chat)) return

  let miNumero = (conn.user?.id?.split(':') || '') + '@s.whatsapp.net'
  let miLid = (conn.user?.lid?.split(':') || '') + '@lid'
  let esMiChat = (m.chat === miNumero || m.chat === miLid || m.sender === m.chat)

  // Si es chat con otra persona, ignorar tus propios mensajes
  if (!esMiChat && m.fromMe) return

  // Revisar si está guardado en tus contactos de WhatsApp
  let contacto = conn.contacts?.[m.chat]
  let esContactoGuardado = Boolean(contacto && contacto.name)

  // - Si es tu chat "Tú": responde SIEMPRE sin necesidad de .autopriv on
  // - Si NO es contacto guardado (desconocido): responde SIEMPRE sin necesidad de .autopriv on
  // - Si SÍ es contacto guardado: solo responde si activaste .autopriv on
  if (!esMiChat && esContactoGuardado) {
    if (!chatsActivos.has(m.chat)) return
  }

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    let instruccion = esMiChat
      ? `Eres Luna, la asistente de inteligencia artificial de Yeshua. Conversa con Yeshua de forma amable, divertida, natural y breve en español a lo que te dice: ${m.text}`
      : `Eres Luna, la asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`

    let res = await fetch(`https://delirius.store{encodeURIComponent(instruccion)}`)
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

