// Sets up the consortium on a live network (Sepolia): three member banks, stakes,
// a confirmed demo account, and an open appeal for the supervisor to decide.
// Idempotent: each step checks the current state first.
// Bank wallets are created once and saved to .demo-wallets.json (git-ignored).
const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers } = hre;

const WALLET_FILE = path.join(__dirname, "..", ".demo-wallets.json");
const TOP_UP = ethers.parseEther("0.013");
const STAKE_MIN = ethers.parseEther("0.01");

function loadOrCreateBanks() {
  if (fs.existsSync(WALLET_FILE)) return JSON.parse(fs.readFileSync(WALLET_FILE, "utf8"));
  const banks = ["Bank A", "Bank B", "Bank C"].map((name) => {
    const w = ethers.Wallet.createRandom();
    return { name, address: w.address, privateKey: w.privateKey };
  });
  fs.writeFileSync(WALLET_FILE, JSON.stringify(banks, null, 2));
  console.log("created bank wallets, saved to .demo-wallets.json (git-ignored)");
  return banks;
}

async function main() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "web", "deployments.json"), "utf8"));
  const [gov] = await ethers.getSigners();
  const mule = await ethers.getContractAt("MuleAlertNetwork", d.addresses.MuleAlertNetwork, gov);
  const banks = loadOrCreateBanks().map((b) => ({ ...b, signer: new ethers.Wallet(b.privateKey, ethers.provider) }));

  for (const b of banks) {
    // 1. fund
    const bal = await ethers.provider.getBalance(b.address);
    if (bal < TOP_UP) {
      await (await gov.sendTransaction({ to: b.address, value: TOP_UP - bal })).wait();
      console.log(`funded ${b.name}`);
    }
    // 2. membership
    if (!(await mule.isMember(b.address))) {
      await (await mule.addMember(b.address)).wait();
      console.log(`added member ${b.name}`);
    }
    // 3. stake
    if ((await mule.stakeOf(b.address)) < STAKE_MIN) {
      await (await mule.connect(b.signer).stake({ value: STAKE_MIN })).wait();
      console.log(`${b.name} staked 0.01 ETH`);
    }
  }

  // 4. demo account: two banks confirm it, then bank A appeals (left open for the supervisor)
  const h = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));
  const acct = h("salt-2026::ACC-SEPOLIA-01");
  const model = h("sachet-v1");
  const status = Number((await mule.accounts(acct)).status);
  if (status === 0) {
    await (await mule.connect(banks[0].signer).reportAccount(acct, h("evidence-A"), model)).wait();
    await (await mule.connect(banks[1].signer).reportAccount(acct, h("evidence-B"), model)).wait();
    console.log("demo account reported by Bank A and Bank B (confirmed)");
  }
  if (Number((await mule.accounts(acct)).status) === 2) {
    await (await mule.connect(banks[0].signer).fileAppeal(acct)).wait();
    console.log("Bank A filed an appeal on the demo account (open for governance)");
  }
  console.log("demo account hash:", acct);
  for (const b of banks) console.log(b.name, b.address);
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
