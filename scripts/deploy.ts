import { ethers } from "hardhat";

async function main() {
  console.log("Deploying Proofify contract...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with the account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  // Deploy Proofify contract
  const Proofify = await ethers.getContractFactory("Proofify");
  const proofify = await Proofify.deploy();

  await proofify.waitForDeployment();

  const address = await proofify.getAddress();
  console.log("Proofify deployed to:", address);

  // Wait for a few block confirmations on testnets
  const network = await ethers.provider.getNetwork();
  if (network.chainId !== 31337n) {
    console.log("\nWaiting for block confirmations...");
    await proofify.deploymentTransaction()?.wait(5);
  }

  // Optional: Verify contract data
  try {
    console.log("\nContract Info:");
    console.log("Name:", await proofify.name());
    console.log("Symbol:", await proofify.symbol());
    console.log("Total Supply:", await proofify.totalSupply());
  } catch (error) {
    console.log("Note: Contract deployed successfully. Contract info will be available once indexed by the network.");
    console.log("You can verify the deployment at: https://sepolia.basescan.org/address/" + address);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });