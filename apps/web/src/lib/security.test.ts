import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FORBIDDEN_FRONTEND_SECRET = "OPENAI" + "_API_KEY";

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const fullPath = join(directory, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory()) {
      return collectSourceFiles(fullPath);
    }

    if (/\.(css|html|json|ts|tsx)$/.test(entry) && !entry.endsWith(".test.ts")) {
      return [fullPath];
    }

    return [];
  });
}

describe("frontend secret isolation", () => {
  it("does not reference server-only OpenAI API key names", () => {
    const root = join(process.cwd(), "src");
    const matches = collectSourceFiles(root).filter((file) =>
      readFileSync(file, "utf8").includes(FORBIDDEN_FRONTEND_SECRET)
    );

    expect(matches).toEqual([]);
  });
});
