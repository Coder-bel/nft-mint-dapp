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

export default function App() {
  const { address, isConnected } = useAccount()
  const { data: balance } = useBalance({ address })
  const [uri, setUri] = useState('ipfs://test')

  const { writeContract, data: hash, isPending, error } = useWriteContract()
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash })

  function handleMint() {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: mintNftAbi,
      functionName: 'mint',
      args: [uri],
    })
  }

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

          <div style={{ marginTop: 24 }}>
            <input
              value={uri}
              onChange={(e) => setUri(e.target.value)}
              placeholder="ipfs://..."
              style={{ width: '100%', padding: 8, marginBottom: 12 }}
            />
            <button onClick={handleMint} disabled={isPending || isConfirming}>
              {isPending ? 'Confirm in wallet...' : isConfirming ? 'Minting...' : 'Mint NFT'}
            </button>
          </div>

          {hash && (
            <p>
              Tx:{' '}
              <a href={`https://sepolia.etherscan.io/tx/${hash}`} target="_blank" rel="noreferrer">
                view on Etherscan
              </a>
            </p>
          )}
          {isSuccess && <p>✅ Minted successfully!</p>}
          {error && <p style={{ color: 'tomato' }}>Error: {error.message.slice(0, 200)}</p>}
        </>
      )}
    </div>
  )
}
