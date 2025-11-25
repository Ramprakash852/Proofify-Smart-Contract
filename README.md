# Proofify

Proofify is an ERC-721–based blockchain protocol that issues verifiable skill and project proof NFTs for freelancers. Each NFT represents authenticated proof of work completed for a client. Minting is secured through client-side signature verification, ensuring only legitimate, approved work can be turned into an NFT.

## Table of Contents
1. Overview
2. Features
3. Project Structure
4. Technology Stack
5. Prerequisites
6. Installation
7. Environment Configuration
8. Common Tasks
9. Compilation
10. Testing
11. Gas Reporting
12. Deployment
13. TypeChain Usage
14. Scripts
15. Troubleshooting
16. License

## 1. Overview
Proofify is an ERC-721–based blockchain protocol that issues **verifiable skill and project proof NFTs** for freelancers. Each NFT represents authenticated proof of work completed for a client. Minting is secured through **client-side signature verification**, ensuring only legitimate, approved work can be turned into an NFT.

The contract maintains a record of freelancer achievements, project metadata, and completion statuses. Once minted, each Skill NFT becomes a **permanent, tamper-proof credential** that freelancers can showcase across platforms.

### **Core features include:**

- ✔️ **Signature-verified NFT minting** (client-authorized)  
- ✔️ **SkillNFT metadata storage** (project name, URI, client, freelancer)  
- ✔️ **Work completion tracking**  
- ✔️ **Freelancer token indexing**  
- ✔️ **Total supply & per-freelancer NFT aggregation**

This system enables a **trustless, decentralized way** to validate professional experience and build **on-chain reputational identity**.



## 2. Features
- Hardhat development environment ([hardhat.config.ts](hardhat.config.ts))
- Solidity contract ([contracts/Proofify.sol](contracts/Proofify.sol))
- Unit tests ([test/Proofify.test.ts](test/Proofify.test.ts))
- Deployment script ([scripts/deploy.ts](scripts/deploy.ts))
- TypeScript typings via TypeChain ([typechain-types/index.ts](typechain-types/index.ts))
- Artifacts and build info ([artifacts/](artifacts/))
- Automatic contract factory generation ([typechain-types/factories/](typechain-types/factories/))

## 3. Project Structure
```
contracts/          Solidity sources
scripts/            Deployment scripts
test/               Test files
artifacts/          Compiled contract artifacts
typechain-types/    Generated TypeChain typings
hardhat.config.ts   Hardhat configuration
package.json        NPM scripts and dependencies
```

## 4. Technology Stack
- Solidity
- Hardhat
- TypeScript
- Ethers.js
- TypeChain
- Node.js

## 5. Prerequisites
- Node.js (LTS recommended)
- npm or yarn
- (Optional) Docker for isolated environments

Verify versions:
```shell
node -v
npm -v
```

## 6. Installation
```shell
git clone <repository-url>
cd Proofify
npm install
```

## 7. Environment Configuration
Copy example environment file:
```shell
cp .env.example .env
```
Edit `.env` with required values (RPC URL, private key, API keys). Keep secrets out of version control.

## 8. Common Tasks
```shell
npx hardhat help
npx hardhat accounts
npx hardhat clean
```

## 9. Compilation
```shell
npx hardhat compile
```
Outputs go to [artifacts/](artifacts/) and cache to [cache/solidity-files-cache.json](cache/solidity-files-cache.json).

## 10. Testing
Tests are in [test/Proofify.test.ts](test/Proofify.test.ts).
```shell
npx hardhat test
```

## 11. Gas Reporting
Enable gas reporting:
```shell
REPORT_GAS=true npx hardhat test
```

## 12. Deployment
Script: [scripts/deploy.ts](scripts/deploy.ts)
Local network:
```shell
npx hardhat node
npx hardhat run scripts/deploy.ts --network localhost
```
Configure networks in [hardhat.config.ts](hardhat.config.ts). Example (replace placeholders in config):
```ts
// Add in hardhat.config.ts networks section
// mainnet: { url: process.env.MAINNET_RPC!, accounts: [process.env.PRIVATE_KEY!] }
```

## 13. TypeChain Usage
Regenerate typings after compilation:
```shell
npx hardhat compile
```
Import factories:
```ts
import { Proofify__factory } from "./typechain-types/factories/Proofify__factory";
```

## 14. Scripts
- Deployment: [scripts/deploy.ts](scripts/deploy.ts)

Run:
```shell
npx hardhat run scripts/deploy.ts --network <networkName>
```

## 15. Troubleshooting
- Delete [artifacts/](artifacts/) and [cache/](cache/) then recompile if build issues occur.
- Ensure `.env` variables are set for live networks.
- Verify private key format (0x prefix).

## 16. License
Add a license section (e.g., MIT) if applicable.

## Next Steps
- Document contract functions in this README.
- Add integration tests and security review notes.
