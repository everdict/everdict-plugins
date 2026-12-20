#!/usr/bin/env node
// Checks a REVIEW.json against the shape everdict-api reads (references/review-json.md): node only, no dependencies.
//   node check-review-json.mjs [path]      path defaults to REVIEW.json in the current directory
// Exit 0: the file is readable as it is. Exit 1: it is not, and every wrong field is printed with what it should be.
// Exit 2: the file could not be read or is not JSON. Warnings (a text longer than the reader keeps) never fail it.
// Where the rules come from (EVE-625): written from references/review-json.md and the EVE-606 issue text, NOT yet compared
// line by line with everdict-api's review-file-read.ts and terms/review-file.ts (not readable from this repository).
// Rules known to be stricter than the issue's list, to be confirmed against the api: unknown fields refused, stage2 absent
// refused, empty strings refused, harnessGaps[].evidence needs one or more items.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const OUTCOMES = ["pass", "problems"];
export const KINDS = ["plan-missed", "quality", "structure", "test", "edge-case", "shortcut"];
export const SEVERITIES = ["critical", "major", "minor"];
export const CRITICAL_REASONS = ["security", "data-loss", "contract", "wont-start"];
export const GAP_KINDS = ["missing-rule", "stale-skill", "hard-to-find-doc", "conflicting-rules"];
export const MAX_FINDINGS = 50;
export const MAX_TEXT = 4000;

const FINDING_FIELDS = ["file", "line", "kind", "severity", "criticalReason", "what", "why", "fix"];
const GAP_FIELDS = ["repository", "harnessFile", "kind", "evidence", "proposal"];

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const show = (value) => (typeof value === "string" ? JSON.stringify(value) : JSON.stringify(value) ?? String(value));
const oneOf = (list) => list.map((item) => `"${item}"`).join(", ");

// Returns { errors, warnings }: each a list of "path: what is wrong" lines. No error means the reader accepts the file.
export function checkReview(review) {
  const errors = [];
  const warnings = [];

  const text = (value, path, { required = true } = {}) => {
    if (typeof value !== "string" || (required && value.trim() === "")) {
      errors.push(`${path}: must be a non-empty string, got ${show(value)}`);
      return;
    }
    if (value.length > MAX_TEXT) {
      warnings.push(`${path}: is ${value.length} characters; the reader keeps ${MAX_TEXT} and cuts the rest`);
    }
  };
  const member = (value, list, path) => {
    if (!list.includes(value)) errors.push(`${path}: must be one of ${oneOf(list)}, got ${show(value)}`);
  };
  const onlyFields = (object, allowed, path) => {
    for (const key of Object.keys(object)) {
      if (!allowed.includes(key)) errors.push(`${path}.${key}: is not a field of the file; remove it (fields: ${allowed.join(", ")})`);
    }
  };

  if (!isObject(review)) {
    return { errors: [`REVIEW.json: must be one JSON object with "stage1" and "stage2", got ${show(review)}`], warnings };
  }
  onlyFields(review, ["stage1", "stage2"], "REVIEW.json");

  const stage1 = review.stage1;
  let outcome;
  let findings = [];
  if (!isObject(stage1)) {
    errors.push(`stage1: must be an object with "outcome" and "findings", got ${show(stage1)}`);
  } else {
    onlyFields(stage1, ["outcome", "findings"], "stage1");
    outcome = stage1.outcome;
    member(outcome, OUTCOMES, "stage1.outcome");
    if (!Array.isArray(stage1.findings)) {
      errors.push(`stage1.findings: must be an array (empty when the outcome is "pass"), got ${show(stage1.findings)}`);
    } else {
      findings = stage1.findings;
    }
  }

  if (findings.length > MAX_FINDINGS) {
    warnings.push(`stage1.findings: has ${findings.length}; the reader keeps ${MAX_FINDINGS} and cuts the rest, so write the ${MAX_FINDINGS} that weigh most`);
  }
  if (outcome === "pass" && findings.length > 0) {
    errors.push(`stage1.findings: must be empty when stage1.outcome is "pass", has ${findings.length}; with findings the outcome is "problems"`);
  }
  if (outcome === "problems" && Array.isArray(stage1?.findings) && findings.length === 0) {
    errors.push(`stage1.findings: must name at least one finding when stage1.outcome is "problems"; with none the outcome is "pass"`);
  }

  findings.forEach((finding, index) => {
    const path = `stage1.findings[${index}]`;
    if (!isObject(finding)) {
      errors.push(`${path}: must be an object, got ${show(finding)}`);
      return;
    }
    onlyFields(finding, FINDING_FIELDS, path);
    text(finding.file, `${path}.file`);
    if (!Number.isInteger(finding.line) || finding.line < 1) {
      errors.push(`${path}.line: must be a positive whole number (one-based), got ${show(finding.line)}`);
    }
    member(finding.kind, KINDS, `${path}.kind`);
    member(finding.severity, SEVERITIES, `${path}.severity`);
    if (finding.severity === "critical") {
      if (finding.criticalReason === undefined) {
        errors.push(`${path}.criticalReason: is required when severity is "critical"; one of ${oneOf(CRITICAL_REASONS)}`);
      } else {
        member(finding.criticalReason, CRITICAL_REASONS, `${path}.criticalReason`);
      }
    } else if (finding.criticalReason !== undefined) {
      errors.push(`${path}.criticalReason: only goes with severity "critical", this is ${show(finding.severity)}; remove it`);
    }
    text(finding.what, `${path}.what`);
    text(finding.why, `${path}.why`);
    text(finding.fix, `${path}.fix`);
  });

  const stage2 = review.stage2;
  if (stage2 === undefined) {
    errors.push(`stage2: is missing; write null when there is no harness analysis (always when the outcome is "pass")`);
  } else if (stage2 !== null) {
    if (outcome === "pass") {
      errors.push(`stage2: must be null when stage1.outcome is "pass"`);
    }
    if (!isObject(stage2)) {
      errors.push(`stage2: must be null or an object with "harnessGaps" and "plainMistakes", got ${show(stage2)}`);
    } else {
      onlyFields(stage2, ["harnessGaps", "plainMistakes"], "stage2");
      if (!Array.isArray(stage2.harnessGaps)) {
        errors.push(`stage2.harnessGaps: must be an array (empty when there is no gap), got ${show(stage2.harnessGaps)}`);
      } else {
        stage2.harnessGaps.forEach((gap, index) => {
          const path = `stage2.harnessGaps[${index}]`;
          if (!isObject(gap)) {
            errors.push(`${path}: must be an object, got ${show(gap)}`);
            return;
          }
          onlyFields(gap, GAP_FIELDS, path);
          text(gap.repository, `${path}.repository`);
          text(gap.harnessFile, `${path}.harnessFile`);
          member(gap.kind, GAP_KINDS, `${path}.kind`);
          if (!Array.isArray(gap.evidence) || gap.evidence.length === 0) {
            errors.push(`${path}.evidence: must be an array of at least one string (a run or trace id, a round question number), got ${show(gap.evidence)}`);
          } else {
            gap.evidence.forEach((item, at) => text(item, `${path}.evidence[${at}]`));
          }
          text(gap.proposal, `${path}.proposal`);
        });
      }
      if (!Array.isArray(stage2.plainMistakes)) {
        errors.push(`stage2.plainMistakes: must be an array of finding numbers (empty when there are none), got ${show(stage2.plainMistakes)}`);
      } else {
        stage2.plainMistakes.forEach((number, index) => {
          if (!Number.isInteger(number) || number < 1 || number > findings.length) {
            errors.push(
              `stage2.plainMistakes[${index}]: must be a finding's position counted from 1, between 1 and ${findings.length}, got ${show(number)}`,
            );
          }
        });
      }
    }
  }

  return { errors, warnings };
}

function main(argv) {
  const path = argv[0] ?? "REVIEW.json";
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (error) {
    console.error(`${path}: cannot be read: ${error.message}`);
    return 2;
  }
  let review;
  try {
    review = JSON.parse(raw);
  } catch (error) {
    console.error(`${path}: is not JSON: ${error.message}`);
    return 2;
  }
  const { errors, warnings } = checkReview(review);
  for (const line of warnings) console.warn(`warning: ${line}`);
  if (errors.length > 0) {
    console.error(`${path} is not a readable review; fix these ${errors.length} and run this check again:`);
    for (const line of errors) console.error(`  ${line}`);
    return 1;
  }
  console.log(`${path}: ok`);
  return 0;
}

// Node resolves import.meta.url to the real path but leaves process.argv[1] as typed, so a skill folder placed by symlink
// would differ and the check would run nothing and exit 0. Compare real paths.
const isEntry = () => {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return process.argv[1] === fileURLToPath(import.meta.url);
  }
};
if (isEntry()) process.exitCode = main(process.argv.slice(2));
