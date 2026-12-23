const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AuditLedger", function () {
  let ledger, alice, bob;
  const dataHash = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));

  beforeEach(async function () {
    [alice, bob] = await ethers.getSigners();
    ledger = await ethers.deployContract("AuditLedger");
  });

  it("links each block to the previous hash, starting from genesis", async function () {
    await ledger.connect(alice).append("CASE-1", "CASE_OPENED", dataHash("open"));
    await ledger.connect(bob).append("CASE-1", "ALERT_REVIEWED", dataHash("review"));

    const blocks = await ledger.getBlocks("CASE-1");
    expect(blocks.length).to.equal(2);
    expect(blocks[0].prevHash).to.equal(ethers.ZeroHash);
    expect(blocks[1].prevHash).to.equal(blocks[0].thisHash);
    expect(blocks[0].investigator).to.equal(alice.address);
    expect(blocks[1].investigator).to.equal(bob.address);
  });

  it("keeps cases independent", async function () {
    await ledger.append("CASE-A", "CASE_OPENED", dataHash("a"));
    await ledger.append("CASE-B", "CASE_OPENED", dataHash("b"));
    expect(await ledger.blockCount("CASE-A")).to.equal(1);
    expect(await ledger.blockCount("CASE-B")).to.equal(1);
    const [a] = await ledger.getBlocks("CASE-A");
    const [b] = await ledger.getBlocks("CASE-B");
    expect(a.prevHash).to.equal(ethers.ZeroHash);
    expect(b.prevHash).to.equal(ethers.ZeroHash);
  });

  it("verifies an untouched chain", async function () {
    await ledger.append("CASE-1", "CASE_OPENED", dataHash("1"));
    await ledger.append("CASE-1", "SAR_DRAFTED", dataHash("2"));
    await ledger.append("CASE-1", "CASE_CLOSED", dataHash("3"));
    const [valid] = await ledger.verify("CASE-1");
    expect(valid).to.equal(true);
  });

  it("verifies an empty case as valid", async function () {
    const [valid] = await ledger.verify("NOPE");
    expect(valid).to.equal(true);
  });

  it("rejects empty case ids and event types", async function () {
    await expect(ledger.append("", "X", dataHash("x"))).to.be.revertedWith("empty case id");
    await expect(ledger.append("C", "", dataHash("x"))).to.be.revertedWith("empty event type");
  });

  it("emits BlockAppended", async function () {
    await expect(ledger.append("CASE-1", "CASE_OPENED", dataHash("e")))
      .to.emit(ledger, "BlockAppended");
  });
});
