import { describe, expect, it } from "vitest";
import { projectLabel } from "../project-label";

describe("projectLabel", () => {
  it("is the folder name when that is enough", () => {
    expect(projectLabel("/Users/me/work/factory", ["/Users/me/work/factory", "/Users/me/work/api"])).toBe("factory");
    expect(projectLabel("/work/bt")).toBe("bt");
  });

  it("adds parents until folders with the same name differ", () => {
    const paths = ["/Users/me/a/app", "/Users/me/b/app"];
    expect(paths.map((path) => projectLabel(path, paths))).toEqual(["a/app", "b/app"]);
  });

  it("falls back to the full path when one is a suffix of another", () => {
    expect(projectLabel("/a/app", ["/a/app", "/x/a/app"])).toBe("/a/app");
  });
});
