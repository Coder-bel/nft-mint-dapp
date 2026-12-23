import Gallery from './Gallery'
import { useState } from 'react'
import { ConnectButton } from '@rainbow-me/rainbowkit'
import {
  useAccount,
  useBalance,
  useWriteContract,
  useWaitForTransactionReceipt,
} from 'wagmi'
import { mintNftAbi } from './abi'
import { CONTRACT_ADDRESS } from './contract'
import { uploadImage, uploadMetadata } from './ipfs'

export default function App() {
  const { address, isConnected } = useAccount()
  const { data: balance } = useBalance({ address })

  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [tokenUri, setTokenUri] = useState('')

  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  async function handleMint() {
    if (!file || !name) return
    setUploadError('')
    setUploading(true)
    try {
      const imageCid = await uploadImage(file)
      const metadataCid = await uploadMetadata({
        name,
        description,
        image: `ipfs://${imageCid}`,
      })
      const uri = `ipfs://${metadataCid}`
      setTokenUri(uri)
      writeContract({
        address: CONTRACT_ADDRESS,
        abi: mintNftAbi,
        functionName: 'mint',
        args: [uri],
      })
    } catch (e) {
      setUploadError(e instanceof Error ? e.message.slice(0, 200) : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const busy = uploading || isPending || isConfirming
  const label = uploading
    ? 'Uploading to IPFS...'
    : isPending
      ? 'Confirm in wallet...'
      : isConfirming
        ? 'Minting...'
        : 'Upload and mint'

  return (
    <div style={{ maxWidth: 600, margin: '60px auto', padding: 20 }}>
      <h1>NFT Mint on Sepolia</h1>
      <ConnectButton />

      {isConnected && (
        <>
          <p style={{ marginTop: 24 }}>
            Connected: {address}
            <br />
            Balance:{' '}
            {balance
              ? `${Number(balance.formatted).toFixed(4)} ${balance.symbol}`
              : 'loading...'}
          </p>

          <div style={{ marginTop: 24, display: 'grid', gap: 12 }}>
            <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
            {file && (
              <img src={URL.createObjectURL(file)} alt="preview" style={{ maxWidth: '100%', borderRadius: 8 }} />
            )}
            <input placeholder="NFT name" value={name} onChange={(e) => setName(e.target.value)} style={{ padding: 8 }} />
            <input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} style={{ padding: 8 }} />
            <button onClick={handleMint} disabled={busy || !file || !name}>
              {label}
            </button>
          </div>

          {tokenUri && <p>Metadata: {tokenUri}</p>}
          {hash && (
            <p>
              Tx:{' '}
              <a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">
                view on Etherscan
              </a>
            </p>
          )}
          {isSuccess && <p>NFT Have Been Minted Successfully!</p>}
          {uploadError && <p style={{ color: 'tomato' }}>Upload error: {uploadError}</p>}
          {error && <p style={{ color: 'tomato' }}>Error: {error.message.slice(0, 200)}</p>}
          <Gallery refreshKey={isSuccess} />
        </>
      )}
    </div>
  )
}
