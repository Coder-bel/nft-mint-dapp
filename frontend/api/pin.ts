import type { VercelRequest, VercelResponse } from '@vercel/node'

const MAX_BYTES = 4 * 1024 * 1024 // Vercel functions cap request bodies at ~4.5 MB

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })

  const jwt = process.env.PINATA_JWT
  if (!jwt) return res.status(500).json({ error: 'PINATA_JWT is not set' })

  let blob: Blob
  let filename: string

  if (req.query.type === 'image') {
    const mime = String(req.headers['x-mime'] || '')
    if (!mime.startsWith('image/')) return res.status(400).json({ error: 'Images only' })
    if (!Buffer.isBuffer(req.body) || req.body.length === 0 || req.body.length > MAX_BYTES) {
      return res.status(400).json({ error: 'Image missing or larger than 4 MB' })
    }
    filename = decodeURIComponent(String(req.headers['x-filename'] || 'image'))
    blob = new Blob([req.body], { type: mime })
  } else if (req.query.type === 'json') {
    filename = 'metadata.json'
    blob = new Blob([JSON.stringify(req.body)], { type: 'application/json' })
  } else {
    return res.status(400).json({ error: 'type must be image or json' })
  }

  const form = new FormData()
  form.append('file', blob, filename)
  form.append('network', 'public')

  const pinata = await fetch('https://uploads.pinata.cloud/v3/files', {
    method: 'POST',
    headers: { Authorization: `Bearer ${jwt}` },
    body: form,
  })
  const json = await pinata.json()
  if (!pinata.ok) return res.status(502).json({ error: json })

  return res.status(200).json({ cid: json.data.cid })
}
