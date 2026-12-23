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
    <>
      <div className="section-title">
        <h2>My NFTs</h2>
        <span>{mine.length} minted</span>
      </div>

      {mine.length === 0 && <div className="empty">No NFTs yet. Mint your first one above.</div>}

      <div className="grid">
        {mine.length > 0 && items.length === 0 &&
          mine.map((id) => (
            <div key={String(id)} className="nft skeleton">
              <div className="nft-img">Loading...</div>
              <div className="nft-body"><strong>Token #{String(id)}</strong></div>
            </div>
          ))}

        {items.map((item) => (
          <a
            key={String(item.id)}
            className="nft"
            href={`https://sepolia.etherscan.io/nft/${CONTRACT_ADDRESS}/${item.id}`}
            target="_blank"
            rel="noreferrer"
          >
            <div className="nft-img">
              <span className="nft-id">#{String(item.id)}</span>
              {item.meta?.image ? (
                <img src={toHttp(item.meta.image)} alt={item.meta.name ?? 'NFT'} />
              ) : (
                <span>{item.failed ? 'Metadata unavailable' : 'Loading...'}</span>
              )}
            </div>
            <div className="nft-body">
              <strong>{item.meta?.name ?? `Token #${item.id}`}</strong>
              {item.meta?.description && <p>{item.meta.description}</p>}
            </div>
          </a>
        ))}
      </div>
    </>
  )
}
