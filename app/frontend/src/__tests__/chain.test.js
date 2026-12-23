import { describe, expect, it } from "vitest";
import { ethers } from "ethers";
import { claimCode, defaultRpcUrl, keccakText, MULE_STATUS, shortAddr } from "../chain/client";

describe("chain helpers", () => {
  it("hashes text the same way the contracts expect", () => {
    expect(keccakText("salt-2026::ACC-88121")).toBe(ethers.keccak256(ethers.toUtf8Bytes("salt-2026::ACC-88121")));
    expect(keccakText("a")).not.toBe(keccakText("b"));
    const id = keccakText("PM-KISAN");
    const clause = keccakText("rule");
    const code = claimCode(id, 1, clause, "income 2L", true);
    expect(code).toMatch(/^0x[0-9a-f]{64}$/);
    expect(claimCode(id, 1, clause, "income 9L", true)).not.toBe(code);
    expect(claimCode(id, 2, clause, "income 2L", true)).not.toBe(code);
    expect(claimCode(id, 1, clause, "income 2L", false)).not.toBe(code);
    expect(defaultRpcUrl(31337)).toBe("http://127.0.0.1:8545");
    expect(defaultRpcUrl(11155111)).toMatch(/^https:/);
  });

  it("uses the same status order as the MuleAlertNetwork enum", () => {
    expect(MULE_STATUS).toEqual(["None", "Flagged", "Confirmed", "Appealed", "Cleared"]);
  });

  it("shortens addresses for display", () => {
    expect(shortAddr("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")).toBe("0xf39Fd6…2266");
    expect(shortAddr("")).toBe("");
  });
});
