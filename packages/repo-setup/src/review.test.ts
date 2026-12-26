import { expect, test } from "vitest";

import {
  failedChecks,
  hasFinished,
  haveEnded,
  isCommit,
  isReason,
  isReview,
  minutesToWait,
} from "./review.ts";

test("waits as long as the tool says, and one minute more", () => {
  expect(minutesToWait("> **Next included review available in 40 minutes.**")).toBe(41);
  expect(minutesToWait("Next included review available in 1 hour and 5 minutes.")).toBe(66);
});

test("does not wait when there is no limit", () => {
  expect(minutesToWait("No actionable comments were generated in the recent review.")).toBeUndefined();
});

test("does not take an answer in a thread for a review", () => {
  expect(isReview({ state: "COMMENTED", bodyText: "" })).toBe(false);
  expect(isReview({ state: "COMMENTED", bodyText: "Review comments" })).toBe(true);
  expect(isReview({ state: "APPROVED", bodyText: "" })).toBe(true);
});

const check = { name: "CodeRabbit", state: "SUCCESS", completedAt: "2026-12-26T16:05:14Z" };
const kodus = { ...check, name: "Kody Code Review" };
const web = { ...check, name: "web" };
const pending = { state: "PENDING" };

test("sees in the check of a tool that it has finished", () => {
  const asked = "2026-12-26T15:59:15Z";
  expect(hasFinished([check], "CodeRabbit", asked)).toBe(true);
  expect(hasFinished([check], "CodeRabbit")).toBe(true);
  expect(hasFinished([check], "Kody Code Review", asked)).toBe(false);
  expect(hasFinished([kodus], "Kody Code Review", asked)).toBe(true);
  expect(hasFinished([{ ...check, state: "SKIPPED" }], "CodeRabbit", asked)).toBe(false);
  expect(hasFinished([check], "CodeRabbit", "2026-12-26T16:10:00Z")).toBe(false);
});

test("lets a failing test stop a review, but not a failing review tool", () => {
  expect(failedChecks([web, { ...web, state: "FAILURE" }])).toEqual(["web: FAILURE"]);
  const failure = { state: "FAILURE" };
  expect(failedChecks([{ ...check, ...failure }, { ...kodus, ...failure }, web])).toEqual([]);
});

test("waits for our own checks", () => {
  expect(haveEnded([web, check], "CodeRabbit")).toBe(true);
  expect(haveEnded([{ ...web, ...pending }], "CodeRabbit")).toBe(false);
});

test("waits for a review by the same tool that is running", () => {
  expect(haveEnded([web, { ...kodus, ...pending }], "Kody Code Review")).toBe(false);
});

test("does not wait for the other tool", () => {
  expect(haveEnded([web, { ...kodus, ...pending }], "CodeRabbit")).toBe(true);
});

test("does not take a list without our own checks for finished", () => {
  expect(haveEnded([], "CodeRabbit")).toBe(false);
  expect(haveEnded([{ ...kodus, state: "SKIPPED" }], "CodeRabbit")).toBe(false);
});

test("knows a commit from other words", () => {
  expect(isCommit("c7728a1")).toBe(true);
  expect(isCommit("wrong")).toBe(false);
});

test("does not take a single word as the reason to close a finding", () => {
  expect(isReason("The app moves the slots, so the check has to wait.")).toBe(true);
  expect(isReason("wrong")).toBe(false);
});
