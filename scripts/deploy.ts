import { ethers, network } from "hardhat";
import fs from "fs";

async function main() {
    const [deployer] = await ethers.getSigners();
    const networkName = network.name;
    const balance = await ethers.provider.getBalance(deployer.address);

    console.log("═══════════════════════════════════════════════");
    console.log("  AI(r)Drop Contract Deployment");
    console.log("═══════════════════════════════════════════════");
    console.log(`  Network:  ${networkName}`);
    console.log(`  Deployer: ${deployer.address}`);
    console.log(`  Balance:  ${ethers.formatEther(balance)} ETH/AVAX`);
    console.log("═══════════════════════════════════════════════\n");

    if (balance === 0n) {
        throw new Error("Deployer has no funds. Get testnet tokens from a faucet.");
    }

    const deployed: Record<string, string> = {};

    // ═══ STEP 1: Deploy InnovatorToken ═══
    console.log("1/4  Deploying InnovatorToken...");
    const InnovatorToken = await ethers.getContractFactory("InnovatorToken");
    const innovatorToken = await InnovatorToken.deploy(deployer.address);
    await innovatorToken.waitForDeployment();
    deployed.InnovatorToken = await innovatorToken.getAddress();
    console.log(`     ✓ InnovatorToken: ${deployed.InnovatorToken}\n`);

    // ═══ STEP 2: Deploy ProfileNFT ═══
    // ProfileNFT needs a "nexus" address — for AI(r)Drop v1, the deployer acts as nexus
    // (platform backend mints profiles via the deployer wallet)
    console.log("2/4  Deploying ProfileNFT...");
    const ProfileNFT = await ethers.getContractFactory("ProfileNFT");
    const profileNFT = await ProfileNFT.deploy(deployer.address); // deployer = nexus for v1
    await profileNFT.waitForDeployment();
    deployed.ProfileNFT = await profileNFT.getAddress();
    console.log(`     ✓ ProfileNFT:     ${deployed.ProfileNFT}\n`);

    // ═══ STEP 3: Deploy CampaignEscrow ═══
    console.log("3/4  Deploying CampaignEscrow...");
    const CampaignEscrow = await ethers.getContractFactory("CampaignEscrow");
    const campaignEscrow = await CampaignEscrow.deploy(
        deployer.address,  // owner
        deployer.address,  // treasury (deployer for now, update later)
    );
    await campaignEscrow.waitForDeployment();
    deployed.CampaignEscrow = await campaignEscrow.getAddress();
    console.log(`     ✓ CampaignEscrow: ${deployed.CampaignEscrow}\n`);

    // ═══ STEP 4: Deploy RewardDistributor ═══
    console.log("4/4  Deploying RewardDistributor...");
    const RewardDistributor = await ethers.getContractFactory("RewardDistributor");
    const rewardDistributor = await RewardDistributor.deploy(
        deployer.address,           // owner
        deployed.InnovatorToken,    // INOV token
        deployed.ProfileNFT,        // profile NFT
    );
    await rewardDistributor.waitForDeployment();
    deployed.RewardDistributor = await rewardDistributor.getAddress();
    console.log(`     ✓ RewardDistributor: ${deployed.RewardDistributor}\n`);

    // ═══ POST-DEPLOY: Wire contracts together ═══
    console.log("Wiring contracts...");

    // Set RewardDistributor as the InnovatorToken distributor
    const setDistTx = await innovatorToken.setDistributor(deployed.RewardDistributor);
    await setDistTx.wait();
    console.log("  ✓ InnovatorToken.distributor → RewardDistributor");

    // Mint initial INOV supply to RewardDistributor (1,000,000 tokens)
    const initialSupply = ethers.parseEther("1000000");
    const mintTx = await innovatorToken.mint(deployed.RewardDistributor, initialSupply);
    await mintTx.wait();
    console.log(`  ✓ Minted 1,000,000 INOV to RewardDistributor`);

    // ═══ SAVE DEPLOYMENT ═══
    const deploymentDir = `./deployments/${networkName}`;
    if (!fs.existsSync(deploymentDir)) {
        fs.mkdirSync(deploymentDir, { recursive: true });
    }

    const deploymentData = {
        network: networkName,
        chainId: (await ethers.provider.getNetwork()).chainId.toString(),
        deployer: deployer.address,
        timestamp: new Date().toISOString(),
        contracts: deployed,
    };

    const filepath = `${deploymentDir}/deployment.json`;
    fs.writeFileSync(filepath, JSON.stringify(deploymentData, null, 2));

    console.log(`\n═══════════════════════════════════════════════`);
    console.log(`  Deployment complete! Saved to ${filepath}`);
    console.log(`═══════════════════════════════════════════════`);
    console.log(`\n  InnovatorToken:     ${deployed.InnovatorToken}`);
    console.log(`  ProfileNFT:         ${deployed.ProfileNFT}`);
    console.log(`  CampaignEscrow:     ${deployed.CampaignEscrow}`);
    console.log(`  RewardDistributor:  ${deployed.RewardDistributor}`);
    console.log(`\n  Next: run 'npm run verify:${networkName}' to verify on explorer`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
