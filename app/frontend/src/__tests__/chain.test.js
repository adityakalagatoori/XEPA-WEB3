import { describe, expect, it } from "vitest";
import { ethers } from "ethers";
import { keccakText, MULE_STATUS, shortAddr } from "../chain/client";

describe("chain helpers", () => {
  it("hashes text the same way the contracts expect", () => {
    expect(keccakText("salt-2026::ACC-88121")).toBe(ethers.keccak256(ethers.toUtf8Bytes("salt-2026::ACC-88121")));
    expect(keccakText("a")).not.toBe(keccakText("b"));
  });

  it("uses the same status order as the MuleAlertNetwork enum", () => {
    expect(MULE_STATUS).toEqual(["None", "Flagged", "Confirmed", "Appealed", "Cleared"]);
  });

  it("shortens addresses for display", () => {
    expect(shortAddr("0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266")).toBe("0xf39Fd6…2266");
    expect(shortAddr("")).toBe("");
  });
});
