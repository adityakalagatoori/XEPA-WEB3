const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DecisionProvenance", function () {
  let dp, owner, signer, other;
  const modelHash = ethers.keccak256(ethers.toUtf8Bytes("fraud-model-v2"));
  const inputHash = ethers.keccak256(ethers.toUtf8Bytes("txn-batch-7"));
  const outputHash = ethers.keccak256(ethers.toUtf8Bytes("score=0.91"));

  async function signDecision(wallet, i, o, m) {
    const digest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(["bytes32", "bytes32", "bytes32"], [i, o, m]));
    return wallet.signMessage(ethers.getBytes(digest));
  }

  beforeEach(async function () {
    [owner, signer, other] = await ethers.getSigners();
    dp = await ethers.deployContract("DecisionProvenance");
    await dp.connect(owner).setSigner(signer.address, true);
    await dp.connect(owner).registerModel(modelHash, "v2.0");
  });

  it("records a decision signed by an authorized signer", async function () {
    const sig = await signDecision(signer, inputHash, outputHash, modelHash);
    await expect(dp.recordDecision(inputHash, outputHash, modelHash, sig)).to.emit(dp, "DecisionRecorded");
    const d = await dp.getDecision(0);
    expect(d.modelHash).to.equal(modelHash);
    expect(d.signer).to.equal(signer.address);
    expect(await dp.decisionCount()).to.equal(1);
  });

  it("rejects signatures from unauthorized wallets", async function () {
    const sig = await signDecision(other, inputHash, outputHash, modelHash);
    await expect(dp.recordDecision(inputHash, outputHash, modelHash, sig)).to.be.revertedWith("unauthorized signer");
  });

  it("rejects a signature reused on a different output", async function () {
    const sig = await signDecision(signer, inputHash, outputHash, modelHash);
    const tampered = ethers.keccak256(ethers.toUtf8Bytes("score=0.10"));
    await expect(dp.recordDecision(inputHash, tampered, modelHash, sig)).to.be.revertedWith("unauthorized signer");
  });

  it("rejects decisions from unregistered models", async function () {
    const other_m = ethers.keccak256(ethers.toUtf8Bytes("unknown"));
    const sig = await signDecision(signer, inputHash, outputHash, other_m);
    await expect(dp.recordDecision(inputHash, outputHash, other_m, sig)).to.be.revertedWith("unknown model");
  });

  it("only owner can register models and signers", async function () {
    await expect(dp.connect(other).registerModel(ethers.ZeroHash, "x")).to.be.revertedWith("not owner");
    await expect(dp.connect(other).setSigner(other.address, true)).to.be.revertedWith("not owner");
  });
});
