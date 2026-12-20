# NFT Mint dApp (Sepolia)

A full-stack ERC-721 NFT minting application on the Ethereum Sepolia testnet. Users connect a wallet and mint an NFT whose metadata URI is stored on-chain.

**Contract (verified on Etherscan):** [0xd4D052C61171c38cFdfB082BC72FBcaA3a69bD1e](https://sepolia.etherscan.io/address/0xd4D052C61171c38cFdfB082BC72FBcaA3a69bD1e)
**Example mint transaction:** [view on Etherscan](https://sepolia.etherscan.io/tx/0x6aa3203eb5ef7e77ead968d27ae0683495613dbe55484c9baf57663e76a63e42)

## Features
- ERC-721 contract built on OpenZeppelin, with a `Minted` event
- Foundry test suite (ownership, ID incrementing, event emission)
- Wallet connection with RainbowKit
- Transaction states in the UI: pending, confirming, confirmed
- Reentrancy-safe ordering (checks, effects, interactions)

## Tech stack
Solidity, Foundry, OpenZeppelin, React, TypeScript, Vite, wagmi, viem, RainbowKit, Alchemy

## Getting started

### Contracts
cd contracts
forge install foundry-rs/forge-std OpenZeppelin/openzeppelin-contracts
forge test

### Frontend
cd frontend
npm install
cp .env.example .env.local   # add your own keys
npm run dev

## Roadmap
- [ ] Image upload to IPFS via Pinata
- [ ] Gallery of minted NFTs
- [ ] Live demo on Vercel

## Security notes
Testnet only. Never commit private keys or `.env` files. Contracts are unaudited.
