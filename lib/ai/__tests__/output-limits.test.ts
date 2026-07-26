import { MAX_OUTPUT_TOKENS } from "../output-limits";

describe("output limits", () => {
  it("exports a MAX_OUTPUT_TOKENS of 8_000", () => {
    expect(MAX_OUTPUT_TOKENS).toBe(8_000);
  });
});
