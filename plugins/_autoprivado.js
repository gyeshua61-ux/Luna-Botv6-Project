let chatsActivos = new Set()

let handler = m => m

handler.before = async function (m, { conn }) {
  if (m.fromMe && m.text) {
    if (m.text.toLowerCase() === '.autopriv on') {
      chatsActivos.add(m.chat)
      await m.reply('🤖 *Asistente activado SOLO para este chat.*')
      return true
    }
    if (m.text.toLowerCase() === '.autopriv off') {
      chatsActivos.delete(m.chat)
      await m.reply('🛑 *Asistente desactivado en este chat.*')
      return true
    }
  }

  if (!chatsActivos.has(m.chat)) return
  if (m.isGroup || m.fromMe || !m.text) return
  if (/^[.#/!]/.test(m.text)) return

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    let prompt = encodeURIComponent(`Eres el asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`)
    let res = await fetch(`https://delirius.store{prompt}`)
    let json = await res.json()
    let respuesta = json.data || json.result || '¡Hola! Soy el asistente de Yeshua. Ahora mismo está ocupado, pero dime en qué te puedo ayudar.'
    await m.reply(respuesta)
  } catch (e) {
    await m.reply('¡Hola! Soy el asistente de Yeshua. En este momento no puede responder personalmente, pero déjame tu mensaje y te contesta pronto.')
  }
}

export default handler

