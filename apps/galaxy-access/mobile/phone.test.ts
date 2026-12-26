import { expect, test } from "vitest";

import { flatten } from "./phone.ts";

test("lists everything on the screen with its text and place", () => {
  const arrow = { b: "[230,27][290,87]", cls: "android.view.View", clickable: true };
  const date = { b: "[304,21][630,61]", cls: "android.widget.TextView", txt: "Saturday Dec 26, 2026" };
  const [, first, second] = flatten({ b: "[0,0][2400,1080]", c: [arrow, date] });

  expect(first).toMatchObject({ text: "", clickable: true, left: 230, right: 290 });
  expect(second).toMatchObject({ text: "Saturday Dec 26, 2026", clickable: false, top: 21, bottom: 61 });
});

test("keeps the place of what is partly outside the screen", () => {
  const [element] = flatten({ b: "[-10,20][100,200]" });

  expect(element).toMatchObject({ left: -10, top: 20, right: 100, bottom: 200 });
});
