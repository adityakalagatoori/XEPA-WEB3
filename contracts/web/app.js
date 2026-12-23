/* global ethers */
const $ = (id) => document.getElementById(id);
const keccakText = (s) => ethers.keccak256(ethers.toUtf8Bytes(s));
const STATUS = ["None", "Flagged", "Confirmed", "Appealed", "Cleared"];

let deployments, abis = {}, provider, signer, account, contracts = {};

// ---------- setup ----------
async function loadConfig() {
  deployments = await (await fetch("deployments.json")).json();
  for (const n of ["AuditLedger", "DecisionProvenance", "SchemeRegistry", "MuleAlertNetwork"]) {
    abis[n] = await (await fetch(`abi/${n}.json`)).json();
  }
  $("addressesView").innerHTML = `<b>Network:</b> ${deployments.network} (chainId ${deployments.chainId})<br>` +
    Object.entries(deployments.addresses).map(([k, v]) => `${k}: <code>${v}</code>`).join("<br>");
}

function toast(msg, isError = false) {
  const t = $("toast");
  t.textContent = msg;
  t.style.borderColor = isError ? "var(--bad)" : "var(--accent)";
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 4500);
}

async function connect() {
  if (!window.ethereum) return toast("No wallet found. Install MetaMask.", true);
  provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  signer = await provider.getSigner();
  account = await signer.getAddress();
  const net = await provider.getNetwork();
  if (Number(net.chainId) !== deployments.chainId) {
    toast(`Wrong network. Switch wallet to chainId ${deployments.chainId}.`, true);
  }
  contracts = {};
  for (const n of Object.keys(abis)) {
    contracts[n] = new ethers.Contract(deployments.addresses[n], abis[n], signer);
  }
  $("walletInfo").textContent = `${account.slice(0, 8)}…${account.slice(-4)} · chain ${Number(net.chainId)}`;
  await showRoles();
}

function need(name) {
  if (!contracts[name]) throw new Error("Connect a wallet first.");
  return contracts[name];
}

async function run(label, fn) {
  try {
    toast(`${label}: waiting for wallet…`);
    const tx = await fn();
    toast(`${label}: submitted ${tx.hash.slice(0, 10)}…`);
    await tx.wait();
    toast(`${label}: confirmed`);
  } catch (e) {
    toast(`${label} failed: ${e.reason || e.shortMessage || e.message}`, true);
  }
}

async function showRoles() {
  if (!account) return;
  const r = [];
  const a = deployments.addresses;
  const mule = contracts.MuleAlertNetwork, dp = contracts.DecisionProvenance, sr = contracts.SchemeRegistry;
  const gov = await mule.governance();
  r.push(`Mule governance: ${gov.toLowerCase() === account.toLowerCase() ? "YES (you)" : "no"}`);
  r.push(`Member bank: ${(await mule.isMember(account)) ? "YES" : "no"}`);
  r.push(`Stake: ${ethers.formatEther(await mule.stakeOf(account))} ETH`);
  r.push(`DecisionProvenance owner: ${(await dp.owner()).toLowerCase() === account.toLowerCase() ? "YES (you)" : "no"}`);
  r.push(`AI signer: ${(await dp.isSigner(account)) ? "YES" : "no"}`);
  r.push(`Scheme authority: ${(await sr.authority()).toLowerCase() === account.toLowerCase() ? "YES (you)" : "no"}`);
  $("rolesView").innerHTML = `<b>Your address:</b> <code>${account}</code><br><br>` + r.join("<br>");
  $("rolesView").classList.remove("muted");
}

// ---------- audit ----------
async function loadCase() {
  const caseId = $("caseId").value.trim();
  const blocks = await contracts.AuditLedger.getBlocks(caseId);
  const tbody = $("blocksTable").querySelector("tbody");
  tbody.innerHTML = blocks.length ? "" : `<tr><td colspan="6" class="muted">No blocks yet for this case.</td></tr>`;
  for (const b of blocks) {
    tbody.insertAdjacentHTML("beforeend",
      `<tr><td>${b.index}</td><td>${b.eventType}</td><td><code>${b.eventDataHash.slice(0, 18)}…</code></td>` +
      `<td><code>${b.thisHash.slice(0, 18)}…</code></td><td><code>${b.investigator.slice(0, 10)}…</code></td>` +
      `<td>${new Date(Number(b.timestamp) * 1000).toISOString().replace("T", " ").slice(0, 19)}</td></tr>`);
  }
  $("verifyResult").textContent = "";
  $("verifyResult").className = "badge";
}

async function verifyCase() {
  const [valid, firstBad] = await contracts.AuditLedger.verify($("caseId").value.trim());
  const el = $("verifyResult");
  el.className = "badge " + (valid ? "ok" : "bad");
  el.textContent = valid ? "Chain verified: no tampering" : `Tampering detected at block ${firstBad}`;
}

// ---------- mule ----------
function accountHash() {
  const h = keccakText($("salt").value + "::" + $("accountId").value.trim());
  $("accountHash").textContent = h;
  return h;
}

async function checkAccount() {
  const h = accountHash();
  const acc = await contracts.MuleAlertNetwork.accounts(h);
  const s = Number(acc.status);
  const cls = s === 2 ? "bad" : s === 1 || s === 3 ? "warn" : "ok";
  $("accountStatus").className = "badge " + cls;
  $("accountStatus").textContent = `${STATUS[s]} · ${acc.reportCount} report(s)`;
  const reports = await contracts.MuleAlertNetwork.reportsFor(h);
  $("reportList").innerHTML = reports.length
    ? reports.map((r) => `Bank <code>${r.bank.slice(0, 10)}…</code> · evidence <code>${r.evidenceHash.slice(0, 12)}…</code> · model <code>${r.modelHash.slice(0, 12)}…</code>`).join("<br>")
    : "No reports yet.";
}

// ---------- decisions ----------
async function recordDecision() {
  const inputHash = keccakText($("decInput").value);
  const outputHash = keccakText($("decOutput").value);
  const modelHash = keccakText($("decModel").value);
  const digest = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ["bytes32", "bytes32", "bytes32"], [inputHash, outputHash, modelHash]));
  const sig = await signer.signMessage(ethers.getBytes(digest));
  await run("Record decision", () => contracts.DecisionProvenance.recordDecision(inputHash, outputHash, modelHash, sig));
  await loadDecision();
}

async function loadDecision() {
  const count = await contracts.DecisionProvenance.decisionCount();
  $("decCount").textContent = count.toString();
  const id = Number($("decId").value);
  if (id >= Number(count)) { $("decisionView").textContent = "No such decision."; return; }
  const d = await contracts.DecisionProvenance.getDecision(id);
  const m = await contracts.DecisionProvenance.models(d.modelHash);
  $("decisionView").innerHTML =
    `Model: <b>${m.registered ? m.version : "unregistered"}</b> <code>${d.modelHash.slice(0, 14)}…</code><br>` +
    `Input hash: <code>${d.inputHash}</code><br>Output hash: <code>${d.outputHash}</code><br>` +
    `Signed by: <code>${d.signer}</code><br>Time: ${new Date(Number(d.timestamp) * 1000).toISOString()}`;
}

// ---------- schemes ----------
async function loadScheme() {
  const id = keccakText($("schemeName").value.trim());
  try {
    const [v, latest] = await contracts.SchemeRegistry.latestVersion(id);
    $("schemeInfo").className = "badge ok";
    $("schemeInfo").textContent = `v${v} · clause ${latest.clauseHash.slice(0, 12)}…`;
    return { id, version: Number(v), clauseHash: latest.clauseHash };
  } catch {
    $("schemeInfo").className = "badge bad";
    $("schemeInfo").textContent = "No versions published";
    return null;
  }
}

async function verifyClaim() {
  const s = await loadScheme();
  if (!s) return toast("Publish a version first.", true);
  const criteriaHash = keccakText($("profile").value);
  const result = $("claimResult").value === "true";
  const claim = ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ["bytes32", "uint256", "bytes32", "bytes32", "bool"],
    [s.id, s.version, s.clauseHash, criteriaHash, result]));
  const ok = await contracts.SchemeRegistry.verifyClaim(s.id, s.version, criteriaHash, result, claim);
  $("claimResultView").className = "badge " + (ok ? "ok" : "bad");
  $("claimResultView").textContent = ok ? `Verified against v${s.version}` : "Claim does not match";
}

// ---------- wiring ----------
function on(id, fn) {
  $(id).addEventListener("click", async () => {
    try { await fn(); } catch (e) { toast(e.reason || e.shortMessage || e.message, true); }
  });
}

function wire() {
  document.querySelectorAll(".tab").forEach((btn) => btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${btn.dataset.tab}`));
  }));

  on("connect", connect);

  // audit
  on("loadCase", loadCase);
  on("verifyCase", verifyCase);
  on("appendEvent", async () => {
    need("AuditLedger");
    const caseId = $("caseId").value.trim();
    const data = $("eventData").value || "(no details)";
    await run("Append event", () => contracts.AuditLedger.append(caseId, $("eventType").value.trim(), keccakText(data)));
    await loadCase();
  });

  // mule
  on("checkAccount", async () => { need("MuleAlertNetwork"); await checkAccount(); });
  on("reportAccount", async () => {
    need("MuleAlertNetwork");
    await run("Report account", () => contracts.MuleAlertNetwork.reportAccount(
      accountHash(), keccakText($("evidenceText").value), keccakText($("modelText").value)));
    await checkAccount();
  });
  on("fileAppeal", async () => {
    need("MuleAlertNetwork");
    await run("File appeal", () => contracts.MuleAlertNetwork.fileAppeal(accountHash()));
    await checkAccount();
  });
  on("resolveUphold", async () => {
    need("MuleAlertNetwork");
    await run("Uphold appeal", () => contracts.MuleAlertNetwork.resolveAppeal(accountHash(), true));
    await checkAccount();
  });
  on("resolveReject", async () => {
    need("MuleAlertNetwork");
    await run("Reject appeal & slash", () => contracts.MuleAlertNetwork.resolveAppeal(accountHash(), false));
    await checkAccount();
  });
  on("stake", async () => {
    need("MuleAlertNetwork");
    await run("Stake", () => contracts.MuleAlertNetwork.stake({ value: ethers.parseEther($("stakeAmt").value) }));
  });
  on("addMember", async () => {
    need("MuleAlertNetwork");
    await run("Add member", () => contracts.MuleAlertNetwork.addMember($("newMember").value.trim()));
  });

  // decisions
  on("recordDecision", async () => { need("DecisionProvenance"); await recordDecision(); });
  on("loadDecision", async () => { need("DecisionProvenance"); await loadDecision(); });
  on("registerModel", async () => {
    need("DecisionProvenance");
    await run("Register model", () => contracts.DecisionProvenance.registerModel(
      keccakText($("regModel").value.trim()), $("regModelDesc").value.trim() || $("regModel").value.trim()));
  });

  // schemes
  on("loadScheme", async () => { need("SchemeRegistry"); await loadScheme(); });
  on("publishVersion", async () => {
    need("SchemeRegistry");
    await run("Publish version", () => contracts.SchemeRegistry.publishVersion(
      keccakText($("schemeName").value.trim()), keccakText($("clauseText").value), keccakText($("sourceDoc").value)));
    await loadScheme();
  });
  on("verifyClaim", async () => { need("SchemeRegistry"); await verifyClaim(); });
  on("flagScam", async () => {
    need("SchemeRegistry");
    await run("Flag scam message", () => contracts.SchemeRegistry.flagScamMessage(
      keccakText($("scamText").value), keccakText($("schemeName").value.trim())));
    $("scamResult").className = "badge warn";
    $("scamResult").textContent = "Flag submitted";
  });
}

loadConfig().then(wire).catch((e) => toast("Could not load deployments.json. Run deploy first. " + e.message, true));
