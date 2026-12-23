// Post-deploy setup for a live network (Sepolia). Idempotent: safe to run more than once.
// Registers the risk model and authorizes the deployer as the AI signer.
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "web", "deployments.json"), "utf8"));
  const [deployer] = await ethers.getSigners();
  const dp = await ethers.getContractAt("DecisionProvenance", d.addresses.DecisionProvenance, deployer);

  const modelHash = ethers.keccak256(ethers.toUtf8Bytes("sachet-v1"));
  const model = await dp.models(modelHash);
  if (!model.registered) {
    await (await dp.registerModel(modelHash, "sachet-v1 (rule-based scoring)")).wait();
    console.log("registered model sachet-v1");
  } else {
    console.log("model sachet-v1 already registered");
  }

  if (!(await dp.isSigner(deployer.address))) {
    await (await dp.setSigner(deployer.address, true)).wait();
    console.log("authorized AI signer:", deployer.address);
  } else {
    console.log("AI signer already authorized:", deployer.address);
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
