import { useMemo, useState, type DragEvent } from 'react'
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
import Gallery from './Gallery'

const MAX_BYTES = 4 * 1024 * 1024
const STEPS = ['Upload to IPFS', 'Confirm in wallet', 'Minted']

export default function App() {
  const { address, isConnected } = useAccount()
  const { data: balance } = useBalance({ address })

  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [uploading, setUploading] = useState(false)
  const [formError, setFormError] = useState('')
  const [tokenUri, setTokenUri] = useState('')
  const [dragging, setDragging] = useState(false)

  const { writeContract, data: hash, isPending, error, reset } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])

  function pick(f: File | undefined) {
    setFormError('')
    if (!f) return
    if (!f.type.startsWith('image/')) return setFormError('Please choose an image file.')
    if (f.size > MAX_BYTES) return setFormError('Image must be under 4 MB.')
    setFile(f)
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault()
    setDragging(false)
    pick(e.dataTransfer.files?.[0])
  }

  async function handleMint() {
    if (!file || !name) return
    setFormError('')
    setUploading(true)
    try {
      const imageCid = await uploadImage(file)
      const metadataCid = await uploadMetadata({ name, description, image: `ipfs://${imageCid}` })
      const uri = `ipfs://${metadataCid}`
      setTokenUri(uri)
      writeContract({ address: CONTRACT_ADDRESS, abi: mintNftAbi, functionName: 'mint', args: [uri] })
    } catch (e) {
      setFormError(e instanceof Error ? e.message.slice(0, 200) : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  function resetAll() {
    setFile(null)
    setName('')
    setDescription('')
    setTokenUri('')
    setFormError('')
    reset()
  }

  const busy = uploading || isPending || isConfirming
  const stage = isSuccess ? 3 : isPending || isConfirming ? 1 : uploading ? 0 : -1
  const label = uploading
    ? 'Uploading to IPFS...'
    : isPending
      ? 'Confirm in your wallet...'
      : isConfirming
        ? 'Minting on Sepolia...'
        : 'Upload and mint'

  const walletError = error
    ? error.message.includes('User rejected')
      ? 'Transaction cancelled in your wallet.'
      : error.message.slice(0, 200)
    : ''

  return (
    <div className="container">
      <header className="header">
        <div className="brand">
          <div className="brand-logo">◆</div>
          Beloved NFT <span className="badge">Sepolia</span>
        </div>
        <ConnectButton showBalance={false} />
      </header>

      <section className="hero">
        <h1>
          Mint your image as an <span className="gradient-text">NFT</span>
        </h1>
        <p>
          Upload any image, pin it to IPFS, and mint it on Ethereum Sepolia in one flow. Free test network, no real money.
        </p>
      </section>

      {!isConnected ? (
        <div className="card connect-card">
          <h2>Connect your wallet to start</h2>
          <p>Use MetaMask or any wallet, and switch to the Sepolia network.</p>
          <div style={{ display: 'inline-block' }}>
            <ConnectButton />
          </div>
        </div>
      ) : (
        <div className="mint-layout">
          <div className="card">
            <h2>1. Choose your image</h2>
            <label
              className={`dropzone ${dragging ? 'dragging' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <input type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} />
              {preview ? (
                <img src={preview} alt="Preview" />
              ) : (
                <div>
                  <div className="icon">🖼️</div>
                  <strong>Click to upload</strong> or drag and drop
                  <div style={{ fontSize: 12 }}>PNG, JPG, GIF, up to 4 MB</div>
                </div>
              )}
            </label>
          </div>

          <div className="card">
            <h2>2. Add details</h2>
            <div className="field">
              <label htmlFor="name">Name</label>
              <input id="name" placeholder="My first NFT" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="desc">Description</label>
              <textarea id="desc" rows={3} placeholder="What is this NFT about?" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>

            <button className="btn" onClick={handleMint} disabled={busy || !file || !name}>
              {label}
            </button>

            <div className="steps">
              {STEPS.map((s, i) => (
                <div key={s} className={`step ${stage > i ? 'done' : stage === i ? 'active' : ''}`}>
                  {stage > i ? '✓ ' : ''}{s}
                </div>
              ))}
            </div>

            {isSuccess && (
              <div className="msg ok">
                🎉 Minted successfully!{' '}
                <a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">View transaction</a>
                <button className="btn secondary" style={{ marginTop: 12 }} onClick={resetAll}>Mint another</button>
              </div>
            )}
            {hash && !isSuccess && (
              <div className="msg ok">
                Transaction sent.{' '}
                <a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">Track on Etherscan</a>
              </div>
            )}
            {(formError || walletError) && <div className="msg err">{formError || walletError}</div>}
            {tokenUri && <div className="stat" style={{ fontSize: 12 }}><span>Metadata</span><span className="mono">{tokenUri.slice(0, 22)}...</span></div>}
          </div>

          <div className="card" style={{ gridColumn: '1 / -1' }}>
            <div className="stat">
              <span>Wallet</span>
              <span className="mono">{address?.slice(0, 6)}...{address?.slice(-4)}</span>
            </div>
            <div className="stat">
              <span>Balance</span>
              <span>{balance ? `${Number(balance.formatted).toFixed(4)} ${balance.symbol}` : 'loading...'}</span>
            </div>
          </div>
        </div>
      )}

      <Gallery refreshKey={isSuccess} />

      <footer className="footer">
        <span>Built with Foundry, wagmi, viem and RainbowKit</span>
        <span>
          <a href="https://github.com/Coder-bel/nft-mint-dapp" target="_blank" rel="noreferrer">GitHub</a>
          {' · '}
          <a href={`https://sepolia.etherscan.io/address/${CONTRACT_ADDRESS}`} target="_blank" rel="noreferrer">Contract</a>
        </span>
      </footer>
    </div>
  )
}
