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

const RPC_URL = import.meta.env.VITE_CHAIN_RPC_URL || "http://127.0.0.1:8545";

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
