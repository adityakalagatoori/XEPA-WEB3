import { describe, expect, it } from "vitest";
import { stageIndexFor } from "../components/StageTracker";
import { actionsFor } from "../components/CaseActions";

describe("case stages", () => {
  it("maps each backend status to its product stage", () => {
    expect(stageIndexFor("Open")).toBe(0);
    expect(stageIndexFor("Pending review")).toBe(1);
    expect(stageIndexFor("Reviewed")).toBe(2);
    expect(stageIndexFor("Closed")).toBe(4);
  });

  it("lets an analyst submit only an open case", () => {
    expect(actionsFor("Open", "analyst").map((m) => m.to)).toEqual(["Pending review"]);
    expect(actionsFor("Pending review", "analyst")).toEqual([]);
  });

  it("lets a supervisor approve, return or close, but never submit", () => {
    expect(actionsFor("Pending review", "supervisor").map((m) => m.to)).toEqual(["Reviewed", "Open"]);
    expect(actionsFor("Reviewed", "supervisor").map((m) => m.to)).toEqual(["Closed"]);
    expect(actionsFor("Open", "supervisor")).toEqual([]);
  });

  it("gives a bank user no case moves", () => {
    expect(actionsFor("Pending review", "bank_user")).toEqual([]);
  });
});
