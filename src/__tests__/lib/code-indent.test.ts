import { describe, it, expect } from "vitest";
import { reindentBraces } from "@/lib/code-indent";

describe("reindentBraces", () => {
  it("fixes messy indentation", () => {
    const input = "function a(x) {\nif (x) {\n        return 1;\n}\n  return 2;\n}";
    expect(reindentBraces(input)).toBe(
      "function a(x) {\n  if (x) {\n    return 1;\n  }\n  return 2;\n}\n",
    );
  });

  it("ignores brackets in strings and comments", () => {
    const input = 'const s = "{{";\n// }\n/* { */\nfoo();';
    expect(reindentBraces(input)).toBe('const s = "{{";\n// }\n/* { */\nfoo();\n');
  });

  it("keeps multi-line template literals as written", () => {
    const input = "const t = `\n   a {\n`;\nbar();";
    expect(reindentBraces(input)).toBe("const t = `\n   a {\n`;\nbar();\n");
  });
});
