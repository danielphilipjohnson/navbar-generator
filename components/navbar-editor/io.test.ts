import { describe, it, expect, beforeEach } from "vitest";
import { saveDraft, loadDraft, clearDraft } from "./autosave";
import { exportProjectJson, parseProjectJson } from "./project-io";
import { createInitialState } from "./store";

describe("autosave", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves and loads a draft", () => {
    const state = createInitialState([{ id: "1", label: "Home", href: "/", type: "link" }]);
    saveDraft(state);
    const loaded = loadDraft();
    expect(loaded).not.toBeNull();
    expect(loaded?.items).toHaveLength(1);
    expect(loaded?.appearance.logo).toBe("acme.");
  });

  it("returns null when no draft exists", () => {
    expect(loadDraft()).toBeNull();
  });

  it("returns null for corrupt data", () => {
    localStorage.setItem("navcms-draft-v1", "not json{{{");
    expect(loadDraft()).toBeNull();
  });

  it("clearDraft removes the saved draft", () => {
    saveDraft(createInitialState([]));
    clearDraft();
    expect(loadDraft()).toBeNull();
  });
});

describe("project-io round-trip", () => {
  it("exports and re-imports a project", () => {
    const state = createInitialState([
      { id: "1", label: "Home", href: "/", type: "link" },
      { id: "2", label: "About", href: "/about", type: "link", isCta: true },
    ]);
    const json = exportProjectJson(state);
    const imported = parseProjectJson(json);
    expect(imported).not.toBeNull();
    expect(imported?.items).toHaveLength(2);
    expect(imported?.items[1].isCta).toBe(true);
    expect(imported?.appearance.brandColor).toBe(state.appearance.brandColor);
  });

  it("rejects invalid JSON", () => {
    expect(parseProjectJson("not json")).toBeNull();
  });

  it("rejects wrong app tag", () => {
    const json = JSON.stringify({ app: "other", version: 1, state: {} });
    expect(parseProjectJson(json)).toBeNull();
  });
});
