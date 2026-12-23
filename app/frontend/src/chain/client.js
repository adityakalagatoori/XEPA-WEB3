import { ethers } from "ethers";
import deployments from "./deployments.json";
import AuditLedgerAbi from "./abi/AuditLedger.json";
import DecisionProvenanceAbi from "./abi/DecisionProvenance.json";
import SchemeRegistryAbi from "./abi/SchemeRegistry.json";
import MuleAlertNetworkAbi from "./abi/MuleAlertNetwork.json";

const ABIS = {
  AuditLedger: AuditLedgerAbi,
  DecisionProvenance: DecisionProvenanceAbi,
  SchemeRegistry: SchemeRegistryAbi,
  MuleAlertNetwork: MuleAlertNetworkAbi,
};

// Matches the shipped deployments.json: Sepolia out of the box, or a local Hardhat node after a localhost deploy.
export const defaultRpcUrl = (chainId) =>
  chainId === 11155111 ? "https://ethereum-sepolia-rpc.publicnode.com" : "http://127.0.0.1:8545";

const RPC_URL = import.meta.env.VITE_CHAIN_RPC_URL || defaultRpcUrl(deployments.chainId);

export const chainInfo = {
  network: deployments.network,
  chainId: deployments.chainId,
  addresses: deployments.addresses,
};

export const MULE_STATUS = ["None", "Flagged", "Confirmed", "Appealed", "Cleared"];

export const keccakText = (text) => ethers.keccak256(ethers.toUtf8Bytes(text));

// Read-only provider: dashboards work without a wallet.
const readProvider = new ethers.JsonRpcProvider(RPC_URL);

export function readContract(name) {
  return new ethers.Contract(deployments.addresses[name], ABIS[name], readProvider);
}

// Public RPC nodes cap the block range of one event query, so read from the deploy block in chunks.
const LOG_CHUNK = 45000;
export async function readEvents(contract, filter) {
  const latest = await readProvider.getBlockNumber();
  const ranges = [];
  for (let from = deployments.deployBlock ?? 0; from <= latest; from += LOG_CHUNK) {
    ranges.push([from, Math.min(from + LOG_CHUNK - 1, latest)]);
  }
  return (await Promise.all(ranges.map(([from, to]) => contract.queryFilter(filter, from, to)))).flat();
}

// Code an applicant shares for an eligibility answer. Same hash SchemeRegistry.verifyClaim recomputes.
export function claimCode(schemeId, version, clauseHash, profile, eligible) {
  return ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(
    ["bytes32", "uint256", "bytes32", "bytes32", "bool"],
    [schemeId, version, clauseHash, keccakText(profile), eligible]));
}

export async function connectWallet() {
  if (!window.ethereum) throw new Error("Install MetaMask to sign on-chain actions.");
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  const signer = await provider.getSigner();
  const { chainId } = await provider.getNetwork();
  return {
    signer,
    account: await signer.getAddress(),
    wrongNetwork: Number(chainId) !== deployments.chainId,
  };
}

export function writeContract(name, signer) {
  return new ethers.Contract(deployments.addresses[name], ABIS[name], signer);
}

export function shortAddr(a) {
  return a ? `${a.slice(0, 8)}…${a.slice(-4)}` : "";
}
