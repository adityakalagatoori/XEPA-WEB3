import { useState } from "react";
import { connectWallet } from "./client";

export function useWallet() {
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState("");

  async function connect() {
    setError("");
    try {
      setWallet(await connectWallet());
    } catch (e) {
      setError(e.shortMessage || e.message);
    }
  }

  return { wallet, error, connect };
}
