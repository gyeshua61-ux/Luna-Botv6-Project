let autoPrivadoActivo = false

let handler = m => m

handler.before = async function (m, { conn }) {
  if (m.fromMe && m.text) {
    if (m.text.toLowerCase() === '.autopriv on') {
      autoPrivadoActivo = true
      await m.reply('🤖 *Auto-respuesta en chats privados ACTIVADA.*')
      return true
    }
    if (m.text.toLowerCase() === '.autopriv off') {
      autoPrivadoActivo = false
      await m.reply('🛑 *Auto-respuesta en chats privados DESACTIVADA.*')
      return true
    }
  }

  if (!autoPrivadoActivo) return
  if (m.isGroup || m.fromMe || !m.text) return
  if (/^[.#/!]/.test(m.text)) return

  try {
    await conn.sendPresenceUpdate('composing', m.chat)
    let prompt = encodeURIComponent(`Eres el asistente virtual de Yeshua en WhatsApp. Responde de forma amable, natural y breve en español a este mensaje: ${m.text}`)
    let res = await fetch(`https://delirius.store{prompt}`)
    let json = await res.json()
    let respuesta = json.data || json.result || '¡Hola! En este momento Yeshua está ocupado, pero dime en qué te puedo ayudar.'
    await m.reply(respuesta)
  } catch (e) {
    await m.reply('¡Hola! En este momento no puedo responder personalmente, pero déjame tu mensaje y te contesto pronto.')
  }
}

export default handler
