let chatsActivos = new Set()
let mensajesBot = new Set()

let handler = m => m

handler.before = async function (m, { conn }) {
  // Evitar que el bot se responda a sus propios mensajes
  if (m.key?.id && mensajesBot.has(m.key.id)) return

  // Encender o apagar en el chat actual
  if (m.fromMe && m.text) {
    if (m.text.toLowerCase() === '.autopriv on') {
      chatsActivos.add(m.chat)
      await m.reply('🤖 *Luna IA activada para este chat.*')
      return true
    }
    if (m.text.toLowerCase() === '.autopriv off') {
      chatsActivos.delete(m.chat)
      await m.reply('🛑 *Luna IA desactivada en este chat.*')
      return true
    }
  }

  if (m.isGroup || !m.text) return
  if (/^[.#/!]/.test(m.text)) return

  let miNumero = conn.user?.id?.split(':') + '@s.whatsapp.net'
  let esMiChat = (m.chat === miNumero)

  // Si es chat con otra persona, ignorar tus propios mensajes
  if (!esMiChat && m.fromMe) return

  // Revisar si la persona está guardada en tu agenda de contactos de WhatsApp
  let contacto = conn.contacts?.[m.chat]
  let esContactoGuardado = Boolean(contacto && contacto.name)

  // Regla:
  // - Si NO es contacto guardado (desconocido), responde SIEMPRE automático.
  // - Si SÍ es contacto guardado (o es tu chat "Tú"), solo responde si activaste .autopriv on en ese chat.
  if (esContactoGuardado || esMiChat) {
    if (!chatsActivos.has(m.chat)) return
  }

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    let instruccion = esMiChat
      ? `Eres Luna, la asistente de inteligencia artificial de Yeshua. Conversa con Yeshua de forma amable, divertida, natural y breve en español a lo que te dice: ${m.text}`
      : `Eres Luna, la asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`

    let res = await fetch(`https://delirius.store{encodeURIComponent(instruccion)}`)
    let json = await res.json()
    let respuesta = json.data || json.result || '¡Hola! Soy el asistente de Yeshua. Ahora mismo está ocupado, pero dime en qué te puedo ayudar.'

    let enviado = await m.reply(respuesta)
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  } catch (e) {
    let enviado = await m.reply('¡Hola! Soy el asistente de Yeshua. En este momento no puede responder personalmente, pero déjame tu mensaje y te contesta pronto.')
    if (enviado?.key?.id) mensajesBot.add(enviado.key.id)
  }
}

export default handler
