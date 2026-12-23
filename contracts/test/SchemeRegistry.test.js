const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SchemeRegistry", function () {
  let reg, auth, other;
  const scheme = ethers.keccak256(ethers.toUtf8Bytes("PM-KISAN"));
  const clause1 = ethers.keccak256(ethers.toUtf8Bytes("income < 2L, land <= 2 ha"));
  const clause2 = ethers.keccak256(ethers.toUtf8Bytes("income < 3L, land <= 2 ha"));
  const src = ethers.keccak256(ethers.toUtf8Bytes("gazette-2026.pdf"));
  const criteria = ethers.keccak256(ethers.toUtf8Bytes("applicant-profile-hash"));

  function claimHash(id, version, clause, crit, result) {
    return ethers.keccak256(
      ethers.AbiCoder.defaultAbiCoder().encode(
        ["bytes32", "uint256", "bytes32", "bytes32", "bool"],
        [id, version, clause, crit, result]
      )
    );
  }

  beforeEach(async function () {
    [auth, other] = await ethers.getSigners();
    reg = await ethers.deployContract("SchemeRegistry");
  });

  it("publishes append-only versions", async function () {
    expect(await reg.publishVersion(scheme, clause1, src)).to.be.ok;
    await reg.publishVersion(scheme, clause2, src);
    expect(await reg.versionCount(scheme)).to.equal(2);
    const [v, latest] = await reg.latestVersion(scheme);
    expect(v).to.equal(2);
    expect(latest.clauseHash).to.equal(clause2);
  });

  it("verifies an eligibility claim against the version it was made under", async function () {
    await reg.publishVersion(scheme, clause1, src);
    await reg.publishVersion(scheme, clause2, src);
    const claim = claimHash(scheme, 1, clause1, criteria, true);
    expect(await reg.verifyClaim(scheme, 1, criteria, true, claim)).to.equal(true);
    // Same claim does not verify against the newer clause version
    expect(await reg.verifyClaim(scheme, 2, criteria, true, claim)).to.equal(false);
    // Flipping the result breaks it
    expect(await reg.verifyClaim(scheme, 1, criteria, false, claim)).to.equal(false);
  });

  it("only the authority can publish and flag", async function () {
    await expect(reg.connect(other).publishVersion(scheme, clause1, src)).to.be.revertedWith("not authority");
    await expect(reg.connect(other).flagScamMessage(ethers.ZeroHash, scheme)).to.be.revertedWith("not authority");
  });

  it("flags scam messages impersonating a scheme", async function () {
    const msg = ethers.keccak256(ethers.toUtf8Bytes("Apply now for PM-KISAN at bit.ly/x"));
    await expect(reg.flagScamMessage(msg, scheme)).to.emit(reg, "ScamMessageFlagged");
    expect(await reg.scamMessageFlagged(msg, scheme)).to.equal(true);
  });

  it("returns a specific past version", async function () {
    await reg.publishVersion(scheme, clause1, src);
    await reg.publishVersion(scheme, clause2, src);
    expect((await reg.versionOf(scheme, 1)).clauseHash).to.equal(clause1);
    await expect(reg.versionOf(scheme, 3)).to.be.revertedWith("bad version");
  });

  it("rejects empty hashes and unknown schemes", async function () {
    await expect(reg.publishVersion(scheme, ethers.ZeroHash, src)).to.be.revertedWith("empty hash");
    await expect(reg.latestVersion(scheme)).to.be.revertedWith("unknown scheme");
  });
});
