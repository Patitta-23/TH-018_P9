import { describe, it, expect } from "vitest";

describe("Check C-02 (R-06): Verification of Required Check Merge Gate", () => {
  it("deliberately fails to demonstrate that a failed status check blocks merging into staging/main", () => {
    // Deliberate test failure for Lab 5 Section 8 Check C-02 evidence
    expect("check-passed").toBe("check-failed-merge-must-be-blocked");
  });
});
