export async function uploadImage(file: File): Promise<string> {
  const res = await fetch('/api/pin?type=image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/octet-stream',
      'x-mime': file.type,
      'x-filename': encodeURIComponent(file.name),
    },
    body: file,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(JSON.stringify(data.error))
  return data.cid as string
}

export async function uploadMetadata(metadata: {
  name: string
  description: string
  image: string
}): Promise<string> {
  const res = await fetch('/api/pin?type=json', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(metadata),
  })
  const data = await res.json()
  if (!res.ok) throw new Error(JSON.stringify(data.error))
  return data.cid as string
}
