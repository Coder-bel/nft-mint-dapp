import { useEffect, useState } from 'react'
import { useAccount, useReadContracts } from 'wagmi'
import { mintNftAbi } from './abi'
import { CONTRACT_ADDRESS } from './contract'

// Change to your Pinata dedicated gateway if ipfs.io is slow,
// e.g. https://your-name.mypinata.cloud/ipfs/
const GATEWAY = 'https://salmon-elderly-cricket-755.mypinata.cloud/ipfs/'
const SCAN_LIMIT = 50

const toHttp = (uri: string) =>
  uri.startsWith('ipfs://') ? GATEWAY + uri.slice(7) : uri

type Meta = { name?: string; description?: string; image?: string }
type Item = { id: bigint; meta?: Meta; failed?: boolean }

export default function Gallery({ refreshKey }: { refreshKey: boolean }) {
  const { address } = useAccount()
  const [items, setItems] = useState<Item[]>([])

  const ids = Array.from({ length: SCAN_LIMIT }, (_, i) => BigInt(i))

  // 1. Who owns each token ID? (unminted IDs fail, which is expected)
  const { data: owners, refetch: refetchOwners } = useReadContracts({
    contracts: ids.map((id) => ({
      address: CONTRACT_ADDRESS,
      abi: mintNftAbi,
      functionName: 'ownerOf' as const,
      args: [id] as const,
    })),
  })

  const mine = ids.filter((_, i) => {
    const r = owners?.[i]
    return (
      r?.status === 'success' &&
      String(r.result).toLowerCase() === address?.toLowerCase()
    )
  })

  // 2. Read the tokenURI of each token I own
  const { data: uris, refetch: refetchUris } = useReadContracts({
    contracts: mine.map((id) => ({
      address: CONTRACT_ADDRESS,
      abi: mintNftAbi,
      functionName: 'tokenURI' as const,
      args: [id] as const,
    })),
    query: { enabled: mine.length > 0 },
  })

  // Refresh after a successful mint
  useEffect(() => {
    if (refreshKey) {
      refetchOwners().then(() => refetchUris())
    }
  }, [refreshKey])

  // 3. Fetch each metadata JSON from IPFS
  const uriList = (uris ?? []).map((r) =>
    r.status === 'success' ? String(r.result) : '',
  )
  const uriKey = uriList.join('|')

  useEffect(() => {
    if (mine.length === 0) {
      setItems([])
      return
    }
    let cancelled = false
    Promise.all(
      mine.map(async (id, i): Promise<Item> => {
        try {
          const res = await fetch(toHttp(uriList[i]))
          return { id, meta: (await res.json()) as Meta }
        } catch {
          return { id, failed: true }
        }
      }),
    ).then((result) => {
      if (!cancelled) setItems(result)
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uriKey])

  if (!address) return null

  return (
    <div style={{ marginTop: 40 }}>
      <h2>My NFTs</h2>
      {mine.length === 0 && <p>No NFTs found for this wallet yet.</p>}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
        {items.map((item) => (
          <div key={String(item.id)} style={{ border: '1px solid #444', borderRadius: 8, padding: 8 }}>
            {item.meta?.image ? (
              <img src={toHttp(item.meta.image)} alt={item.meta.name} style={{ width: '100%', borderRadius: 6 }} />
            ) : (
              <p style={{ fontSize: 12 }}>
                {item.failed ? 'Metadata unavailable' : 'Loading...'}
              </p>
            )}
            <strong>{item.meta?.name ?? `Token #${item.id}`}</strong>
            {item.meta?.description && <p style={{ fontSize: 12, margin: '4px 0 0' }}>{item.meta.description}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
