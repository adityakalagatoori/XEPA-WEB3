# XEPA Integrity Network: project abstract

**Team Goal Diggers** · IIT Hyderabad Blockchain Hackathon (Elan & nVision 2027)

## Abstract

XEPA helps banks catch money-mule accounts together without sharing customer names, and gives wrongly flagged people a fair appeal.

Today a bank sees only its own part of a money trail, case records can be edited later without anyone noticing, and one bank's suspicion can freeze an innocent customer. XEPA uses four Ethereum smart contracts to fix this:

- **AuditLedger** anchors case evidence, so later edits get caught.
- **MuleAlertNetwork** lets banks report accounts as salted hashes. An account is confirmed only when two independent banks report it, and banks lose part of their stake when a flag is rejected on appeal.
- **DecisionProvenance** keeps a signed record of the risk scores sent to it, with the model and inputs behind each one.
- **SchemeRegistry** keeps every published version of a scheme's rules, so a claim can be checked against the version it was made under.

Analysts, supervisors and banks work in one web app; the public can check scheme claims without logging in. Customer details stay off-chain.

**Built with:** Solidity, Hardhat, OpenZeppelin, React, FastAPI, ethers and MetaMask. The contracts are live on Ethereum Sepolia.

## Links

| | |
|---|---|
| Live app | https://xepa-web3.vercel.app |
| Demo video (3:51) | https://youtu.be/J2hXN_FJO2k |
| Source code | https://github.com/adityakalagatoori/XEPA-WEB3 |
| AuditLedger | https://sepolia.etherscan.io/address/0x110FfB1E2bd9911A3de0F459eEe9b5f3F97aFBdf |
| MuleAlertNetwork | https://sepolia.etherscan.io/address/0xb539A3dA6aB87077a6fE5a454e8E2FF926A7fb8A |
| DecisionProvenance | https://sepolia.etherscan.io/address/0x6c93eA4DFFe42F4A2bCB639A8F66746ab3327aa4 |
| SchemeRegistry | https://sepolia.etherscan.io/address/0xcaF071b599A826e4c1304b39C63e998DaBa12814 |
