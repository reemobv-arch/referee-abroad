// Shared storage for the sprint boards, backed by Upstash Redis (REST).
// Env (set in Vercel, not in the repo): UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
// ?board=phase1 (default) or phase2 selects which board.
const keyFor = (b) => `board:referee-abroad-${b === 'phase2' ? 'phase2' : 'phase1'}`

async function redis(cmd) {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  const r = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
  })
  return r.json()
}

export default async function handler(req, res) {
  if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
    return res.status(503).json({ error: 'Storage not configured.' })
  }

  const KEY = keyFor(req.query && req.query.board)
  try {
    if (req.method === 'GET') {
      const out = await redis(['GET', KEY])
      // Surface storage errors instead of reporting an empty board: an empty
      // answer makes the page seed a fresh board and save it over the real one.
      if (out && out.error) return res.status(502).json({ error: `Storage error: ${String(out.error).slice(0, 200)}` })
      let board = null
      try { board = JSON.parse(out.result) } catch { /* empty */ }
      return res.status(200).json({ board })
    }

    if (req.method === 'POST') {
      let body = req.body
      if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = null } }
      const board = body && body.board
      if (!board || typeof board !== 'object') return res.status(400).json({ error: 'Missing board.' })
      const w = await redis(['SET', KEY, JSON.stringify(board)])
      if (w && w.error) return res.status(502).json({ error: `Storage error: ${String(w.error).slice(0, 200)}` })
      return res.status(200).json({ ok: true })
    }

    return res.status(405).json({ error: 'Method not allowed' })
  } catch {
    return res.status(502).json({ error: 'Storage error.' })
  }
}
