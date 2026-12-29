import { describe, it, expect } from "vitest";
import { validateUrl, validateProjectState, migrateProject } from "./validation";
import { createInitialState, defaultAppearance } from "./store";
import { PROJECT_VERSION } from "./store";

describe("validateUrl", () => {
  it("accepts relative paths", () => {
    expect(validateUrl("/about")).toBeNull();
    expect(validateUrl("/products/item-1")).toBeNull();
  });

  it("accepts hash links", () => {
    expect(validateUrl("#section")).toBeNull();
  });

  it("accepts http and https URLs", () => {
    expect(validateUrl("https://example.com")).toBeNull();
    expect(validateUrl("http://localhost:3000")).toBeNull();
  });

  it("accepts mailto and tel", () => {
    expect(validateUrl("mailto:test@example.com")).toBeNull();
    expect(validateUrl("tel:+1234567890")).toBeNull();
  });

  it("rejects javascript: URLs", () => {
    expect(validateUrl("javascript:alert(1)")).toContain("unsafe");
  });

  it("rejects data: URLs", () => {
    expect(validateUrl("data:text/html,<script>")).toContain("unsafe");
  });

  it("rejects vbscript: URLs", () => {
    expect(validateUrl("vbscript:msgbox(1)")).toContain("unsafe");
  });

  it("rejects file: URLs", () => {
    expect(validateUrl("file:///etc/passwd")).toContain("unsafe");
  });

  it("rejects non-http protocols", () => {
    expect(validateUrl("ftp://example.com")).toContain("unsafe protocol");
  });

  it("accepts empty string", () => {
    expect(validateUrl("")).toBeNull();
  });
});

describe("validateProjectState", () => {
  it("validates a correct state", () => {
    const state = createInitialState([{ id: "1", label: "Home", href: "/", type: "link" }]);
    const result = validateProjectState(state);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects non-object input", () => {
    expect(validateProjectState(null).valid).toBe(false);
    expect(validateProjectState("string").valid).toBe(false);
  });

  it("rejects missing items array", () => {
    const state = { ...createInitialState([]), items: "not-an-array" };
    expect(validateProjectState(state).valid).toBe(false);
  });

  it("rejects bad nav item type", () => {
    const state = createInitialState([{ id: "1", label: "X", href: "/", type: "invalid" as never }]);
    const result = validateProjectState(state);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes("type"))).toBe(true);
  });

  it("rejects unsafe href in nav item", () => {
    const state = createInitialState([{ id: "1", label: "X", href: "javascript:alert(1)", type: "link" }]);
    const result = validateProjectState(state);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.includes("unsafe"))).toBe(true);
  });

  it("rejects invalid view mode", () => {
    const state = { ...createInitialState([]), view: "invalid" as never };
    expect(validateProjectState(state).valid).toBe(false);
  });

  it("rejects invalid appearance field type", () => {
    const state = createInitialState([]);
    state.appearance = { ...defaultAppearance, fontSize: "big" as never };
    expect(validateProjectState(state).valid).toBe(false);
  });
});

describe("migrateProject", () => {
  it("accepts current version with valid state", () => {
    const state = createInitialState([]);
    const result = migrateProject({ version: PROJECT_VERSION, state });
    expect(result).not.toBeNull();
  });

  it("rejects future versions", () => {
    const state = createInitialState([]);
    expect(migrateProject({ version: PROJECT_VERSION + 1, state })).toBeNull();
  });

  it("rejects invalid state at current version", () => {
    expect(migrateProject({ version: PROJECT_VERSION, state: { broken: true } })).toBeNull();
  });
});
