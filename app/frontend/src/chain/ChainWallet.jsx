import { chainInfo, shortAddr } from "./client";

// Shared wallet control used by every on-chain panel.
export default function ChainWallet({ wallet, error, onConnect }) {
  return (
    <div className="chain-wallet">
      {wallet ? (
        <span className={`pill ${wallet.wrongNetwork ? "pill-warn" : ""}`}>
          {shortAddr(wallet.account)} · chain {chainInfo.chainId}
          {wallet.wrongNetwork ? " (switch network)" : ""}
        </span>
      ) : (
        <button className="secondary-button" onClick={onConnect}>Connect wallet</button>
      )}
      {error ? <span className="chain-error">{error}</span> : null}
    </div>
  );
}
