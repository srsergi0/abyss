import { serve } from 'bun'

var API_KEY = process.env.OPENROUTER_KEY || ''
var MODEL = 'deepseek/deepseek-v4-flash'
var OR_URL = 'https://openrouter.ai/api/v1/chat/completions'
var MAX_HISTORY = 5

var SYS = 'Eres ABYSS, narrador de horror cosmico lovecraftiano en espanol. 3 opciones exactas, cada una max 25 chars. Usa simbolos: ╔ ═ ╗ ✦ ▸ ◆ ▬ ★ ⋆ ◉. Narracion max 400 chars. Primera escena: viajero llega a pueblo costero, mar negro, estrellas erradas. entity es string vacio si no hay ente presente. Si piden regenerar: mantener chapter visual narration entity, solo cambiar choices.'

var SCHEMA = {
  type: 'json_schema',
  json_schema: {
    name: 'abyss_scene',
    strict: true,
    schema: {
      type: 'object',
      properties: {
        chapter: { type: 'string' },
        visual: { type: 'array', items: { type: 'string' } },
        narration: { type: 'string' },
        entity: { type: 'string' },
        choices: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'], additionalProperties: false } },
      },
      required: ['chapter', 'visual', 'narration', 'entity', 'choices'],
      additionalProperties: false,
    },
  },
}

function trimHistory(msgs) {
  if (msgs.length > MAX_HISTORY * 2) {
    msgs = msgs.slice(-(MAX_HISTORY * 2))
  }
  return msgs
}

function respond(start, data, status) {
  status = status || 200
  console.log('← ' + status + ' (' + (Date.now() - start) + 'ms)')
  return new Response(JSON.stringify(data), {
    status: status,
    headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' },
  })
}

serve({
  port: 3000,
  async fetch(req) {
    console.log('→ ' + req.method + ' ' + req.url)
    var start = Date.now()

    if (req.method === 'OPTIONS') {
      return new Response(null, { headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' } })
    }

    if (req.method === 'GET') {
      return respond(start, { ok: true, message: 'ABYSS alive' })
    }

    if (req.method !== 'POST') {
      return respond(start, { ok: false, error: 'solo POST' }, 405)
    }

    var body
    try {
      body = await req.json()
    } catch {
      return respond(start, { ok: false, error: 'JSON invalido' }, 400)
    }

    var msgs = body.messages || []
    var regenerate = !!body.regenerate
    var opening = body.opening || ''

    msgs = trimHistory(msgs)

    if (msgs.length === 0) {
      msgs = [{ role: 'user', content: opening || 'Comienza ABYSS. Un viajero llega a un pueblo costero donde el mar es negro y las estrellas estan equivocadas.' }]
    }

    if (regenerate && msgs.length >= 2) {
      msgs.push({ role: 'user', content: 'Dame 3 opciones DIFERENTES para este momento. Manten el mismo escenario, narracion y ente. Solo cambia las choices.' })
    }

    var orBody = {
      model: MODEL,
      messages: [{ role: 'system', content: SYS }].concat(msgs),
      response_format: SCHEMA,
      max_tokens: 1024,
    }

    try {
      var res = await fetch(OR_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + API_KEY },
        body: JSON.stringify(orBody),
      })

      if (!res.ok) {
        var errText = await res.text()
        return respond(start, { ok: false, error: 'HTTP ' + res.status })
      }

      var data = await res.json()
      var raw = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content
      if (!raw) { return respond(start, { ok: false, error: 'respuesta vacia' }) }

      var clean = raw.replace(/```json/g, '').replace(/```/g, '').trim()
      var scene = JSON.parse(clean)
      scene.chapter = scene.chapter || 'ABYSS'
      scene.visual = scene.visual || ['✦ ...']
      scene.narration = scene.narration || '...'
      scene.entity = scene.entity || ''

      var newMsgs = trimHistory(msgs.concat([{ role: 'assistant', content: clean }]))
      return respond(start, { ok: true, scene: scene, messages: newMsgs })
    } catch (e) {
      return respond(start, { ok: false, error: e.message })
    }
  },
})

console.log('ABYSS server → http://localhost:3000')
