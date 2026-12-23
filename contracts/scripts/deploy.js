const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

require("dotenv").config();
const WEB = path.join(__dirname, "..", "web");
const CONTRACTS = ["AuditLedger", "DecisionProvenance", "SchemeRegistry", "MuleAlertNetwork"];

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  const network = hre.network.name;
  const { chainId } = await hre.ethers.provider.getNetwork();
  console.log("Network:", network, "| chainId:", chainId.toString(), "| deployer:", deployer.address);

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

  fs.writeFileSync(
    path.join(WEB, "deployments.json"),
    JSON.stringify({ network, chainId: Number(chainId), deployer: deployer.address, addresses }, null, 2)
  );
  for (const name of CONTRACTS) {
    const artifact = require(`../artifacts/contracts/${name}.sol/${name}.json`);
    fs.writeFileSync(path.join(WEB, "abi", `${name}.json`), JSON.stringify(artifact.abi, null, 2));
  }
  console.log("Wrote web/deployments.json and web/abi/*.json");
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
