import { expect, test } from "bun:test";
import { expandMaps } from "./map";

const data = (html: string) => JSON.parse(html.match(/data-map='([^']*)'/)![1].replace(/&#39;/g, "'"));

test("a map block becomes an embed with its pins, areas, routes, view and height", () => {
  const { md, used } = expandMaps(`Text\n<!-- map deerisle\nview: 100, 200, 50\npin: 12100.7, 15238 | Launch's control | L\narea: 0, 0, 10, 20 | Zone\nroute: 1,2; 3,4 | Path\nheight: 300\n-->\nMore`);
  expect(used).toBe(true);
  expect(md).toContain('style="height:300px"');
  expect(md.startsWith("Text\n<figure")).toBe(true);
  const d = data(md);
  expect(d.view).toEqual([100, 200, 50]);
  expect(d.size).toBe(16384);
  expect(d.marks).toEqual([
    { kind: "pin", pts: [[12100.7, 15238]], label: "Launch's control", badge: "L" },
    { kind: "area", pts: [[0, 0], [10, 20]], label: "Zone" },
    { kind: "route", pts: [[1, 2], [3, 4]], label: "Path" },
  ]);
});

test("pages without a block are untouched and load no map", () => {
  expect(expandMaps("# Title\n<!-- a comment -->")).toEqual({ md: "# Title\n<!-- a comment -->", used: false });
});

test("bad input fails the build", () => {
  expect(() => expandMaps("<!-- map mars\npin: 1, 2 | x\n-->")).toThrow('unknown map world "mars"');
  expect(() => expandMaps("<!-- map deerisle\npin: 1, x | Bad\n-->")).toThrow('bad coordinates in "Bad"');
  expect(() => expandMaps("<!-- map deerisle\nzoom: 3\n-->")).toThrow("unknown line");
});

test("label text cannot break out of the attribute or the page", () => {
  const { md } = expandMaps("<!-- map deerisle\npin: 1, 2 | </figure><script>'x'\n-->");
  expect(md).not.toContain("<script>");
  expect(data(md).marks[0].label).toBe("</figure><script>'x'");
});
