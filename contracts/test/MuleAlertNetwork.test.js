const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MuleAlertNetwork", function () {
  const THRESHOLD = 2;
  const MIN_STAKE = ethers.parseEther("1");
  const SLASH = ethers.parseEther("0.5");
  const acct = ethers.keccak256(ethers.toUtf8Bytes("salted-account-123"));
  const ev = ethers.keccak256(ethers.toUtf8Bytes("evidence"));
  const model = ethers.keccak256(ethers.toUtf8Bytes("model-v1"));
  let net, gov, b1, b2, b3, outsider;

  beforeEach(async function () {
    [gov, b1, b2, b3, outsider] = await ethers.getSigners();
    net = await ethers.deployContract("MuleAlertNetwork", [gov.address, THRESHOLD, MIN_STAKE, SLASH]);
    for (const b of [b1, b2, b3]) {
      await net.connect(gov).addMember(b.address);
      await net.connect(b).stake({ value: MIN_STAKE });
    }
  });

  it("confirms an account once the threshold of distinct banks reports it", async function () {
    await net.connect(b1).reportAccount(acct, ev, model);
    expect((await net.accounts(acct)).status).to.equal(1); // Flagged
    await expect(net.connect(b2).reportAccount(acct, ev, model)).to.emit(net, "AccountConfirmed");
    expect((await net.accounts(acct)).status).to.equal(2); // Confirmed
  });

  it("blocks non-members and under-staked banks", async function () {
    await expect(net.connect(outsider).reportAccount(acct, ev, model)).to.be.revertedWith("not a member");
    await net.connect(gov).addMember(outsider.address);
    await expect(net.connect(outsider).reportAccount(acct, ev, model)).to.be.revertedWith("insufficient stake");
  });

  it("allows one report per bank per account", async function () {
    await net.connect(b1).reportAccount(acct, ev, model);
    await expect(net.connect(b1).reportAccount(acct, ev, model)).to.be.revertedWith("already reported");
  });

  it("clears a wrongly flagged account on appeal and slashes reporting banks", async function () {
    await net.connect(b1).reportAccount(acct, ev, model);
    await net.connect(b2).reportAccount(acct, ev, model);
    await net.connect(b1).fileAppeal(acct);
    const govBefore = await ethers.provider.getBalance(gov.address);

    const tx = await net.connect(gov).resolveAppeal(acct, false);
    await expect(tx).to.emit(net, "AppealResolved");
    expect((await net.accounts(acct)).status).to.equal(4); // Cleared
    expect(await net.stakeOf(b1.address)).to.equal(MIN_STAKE - SLASH);
    expect(await net.stakeOf(b2.address)).to.equal(MIN_STAKE - SLASH);
    expect(await net.stakeOf(b3.address)).to.equal(MIN_STAKE);
    expect(await ethers.provider.getBalance(gov.address)).to.be.gt(govBefore);
  });

  it("keeps the account confirmed when an appeal is rejected without slashing", async function () {
    await net.connect(b1).reportAccount(acct, ev, model);
    await net.connect(b2).reportAccount(acct, ev, model);
    await net.connect(b1).fileAppeal(acct);
    await net.connect(gov).resolveAppeal(acct, true);
    expect((await net.accounts(acct)).status).to.equal(2);
    expect(await net.stakeOf(b1.address)).to.equal(MIN_STAKE);
  });

  it("only member banks can file appeals", async function () {
    await net.connect(b1).reportAccount(acct, ev, model);
    await expect(net.connect(outsider).fileAppeal(acct)).to.be.revertedWith("not a member");
  });

  it("only governance can add members and resolve appeals", async function () {
    await expect(net.connect(b1).addMember(outsider.address)).to.be.revertedWith("not governance");
    await net.connect(b1).reportAccount(acct, ev, model);
    await net.connect(b1).fileAppeal(acct);
    await expect(net.connect(b1).resolveAppeal(acct, false)).to.be.revertedWith("not governance");
  });
});
