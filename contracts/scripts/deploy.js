const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

require("dotenv").config();
const WEB = path.join(__dirname, "..", "web");
const APP_CHAIN = path.join(__dirname, "..", "..", "app", "frontend", "src", "chain");
const CONTRACTS = ["AuditLedger", "DecisionProvenance", "SchemeRegistry", "MuleAlertNetwork"];

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;
  const { chainId } = await hre.ethers.provider.getNetwork();
  console.log("Network:", network, "| chainId:", chainId.toString(), "| deployer:", deployer.address);

  const deployBlock = await hre.ethers.provider.getBlockNumber();
  const addresses = {};
  addresses.AuditLedger = await deploy("AuditLedger", []);
  addresses.DecisionProvenance = await deploy("DecisionProvenance", []);
  addresses.SchemeRegistry = await deploy("SchemeRegistry", []);
  // Demo consortium: threshold 2, 0.01 ETH minimum stake, 0.005 ETH slash per wrong report
  // Governance must be a multisig in production (GOVERNANCE_ADDRESS). Local demo falls back to the deployer.
  const governance = process.env.GOVERNANCE_ADDRESS || deployer.address;
  addresses.MuleAlertNetwork = await deploy("MuleAlertNetwork", [
    governance,
    2,
    hre.ethers.parseEther("0.01"),
    hre.ethers.parseEther("0.005"),
  ]);

  // Write to web/ and, when the app is checked out next to this folder, straight into the frontend too.
  const targets = [WEB, APP_CHAIN].filter((dir) => fs.existsSync(dir));
  const deployment = { network, chainId: Number(chainId), deployer: deployer.address, deployBlock, addresses };
  for (const dir of targets) {
    fs.writeFileSync(path.join(dir, "deployments.json"), JSON.stringify(deployment, null, 2) + "\n");
  }
  for (const name of CONTRACTS) {
    const artifact = require(`../artifacts/contracts/${name}.sol/${name}.json`);
    for (const dir of targets) {
      fs.writeFileSync(path.join(dir, "abi", `${name}.json`), JSON.stringify(artifact.abi, null, 2));
    }
  }
  console.log("Wrote deployments.json and abi/*.json to:", targets.map((t) => path.relative(process.cwd(), t)).join(", "));
}

async function deploy(name, args) {
  const c = await hre.ethers.deployContract(name, args);
  await c.waitForDeployment();
  const address = await c.getAddress();
  console.log(`${name.padEnd(20)} ${address}`);
  return address;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
