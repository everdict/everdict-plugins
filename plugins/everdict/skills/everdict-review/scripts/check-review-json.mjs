#!/usr/bin/env node
// Checks a REVIEW.json against the shape everdict-api reads (references/review-json.md): node only, no dependencies.
//   node check-review-json.mjs [path]      path defaults to REVIEW.json in the current directory
// Exit 0: everdict-api reads the file as it is. Exit 1: it does not, and every wrong field is printed with what it should be.
// Exit 2: the file could not be read or is not JSON. A line starting "warning:" never fails the check.
// Where the rules come from (EVE-625): everdict-api at 7a7fcd4a9, apps/server/src/core/evolution/review-workload/
//   decision/review-file-read.ts and terms/review-file.ts, followed rule by rule. An ERROR is a file the api calls
//   unreadable (the whole review is thrown away). A WARNING is what the api accepts or cuts but this skill's docs ask you
//   not to write: a text over 4000 characters, more than 50 findings or gaps, more than 20 evidence items, a plainMistakes
//   number past the findings (the api drops these and marks the file cut); a field the shape does not name (ignored by the
//   api); a critical finding with no criticalReason (the api reads null; the docs say it is always there); no gap and no
//   noGapWhy (the api reads null; the docs ask for the reason); problems with no stage2 (the harness stage was skipped).
//   The fields of EVE-1175 (title, prevents, repeats) only ever warn: the api ignores what it cannot use of them.
// What the api also accepts, so this check does too: an empty text, an omitted or null stage2, a null line (the whole
//   file), a finding's optional "repository" (text or null), an evidence item that is a number, an empty evidence list.
// A change to either api file changes this script, SKILL.md and references/review-json.md together.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const OUTCOMES = ["pass", "problems"];
export const KINDS = ["plan-missed", "quality", "structure", "test", "edge-case", "shortcut"];
export const SEVERITIES = ["critical", "major", "minor"];
export const CRITICAL_REASONS = ["security", "data-loss", "contract", "wont-start"];
export const GAP_KINDS = ["missing-rule", "stale-skill", "hard-to-find-doc", "conflicting-rules", "unchecked-rule"];
export const MAX_FINDINGS = 50;
export const MAX_GAPS = 50;
export const MAX_EVIDENCE = 20;
export const MAX_TEXT = 4000;
export const MAX_TITLE = 60;
export const MAX_FILE_CHARS = 2_000_000;

const FINDING_FIELDS = ["title", "repository", "file", "line", "kind", "severity", "criticalReason", "what", "why", "fix"];
const GAP_FIELDS = ["title", "repository", "harnessFile", "kind", "evidence", "proposal", "prevents", "repeats"];

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const show = (value) => (typeof value === "string" ? JSON.stringify(value) : JSON.stringify(value) ?? String(value));
const oneOf = (list) => list.map((item) => `"${item}"`).join(", ");

// Returns { errors, warnings }: each a list of "path: what is wrong" lines. No error means the reader accepts the file.
export function checkReview(review) {
  const errors = [];
  const warnings = [];

  // The api's textOf: any string, empty too; longer than MAX_TEXT it keeps the first MAX_TEXT characters.
  const text = (value, path) => {
    if (typeof value !== "string") {
      errors.push(`${path}: must be a string, got ${show(value)}`);
      return;
    }
    if (value.length > MAX_TEXT) {
      warnings.push(`${path}: is ${value.length} characters; the reader keeps ${MAX_TEXT} and cuts the rest`);
    }
  };
  const title = (value, path) => {
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
      warnings.push(`${path}: is missing; say in one sentence, within ${MAX_TITLE} characters, what is wrong`);
    } else if (typeof value !== "string") {
      warnings.push(`${path}: must be a string, got ${show(value)}; the reader ignores it`);
    } else if (value.length > MAX_TITLE) {
      warnings.push(`${path}: is ${value.length} characters; keep it within ${MAX_TITLE}`);
    }
  };
  // An optional list: left out or null is none, and a wrong one is only warned about.
  const list = (value, path, what, each) => {
    if (value === undefined || value === null) return;
    if (!Array.isArray(value)) {
      warnings.push(`${path}: must be an array of ${what}, got ${show(value)}; the reader ignores it`);
      return;
    }
    value.forEach((item, index) => each(item, `${path}[${index}]`));
  };
  const member = (value, list, path) => {
    if (!list.includes(value)) errors.push(`${path}: must be one of ${oneOf(list)}, got ${show(value)}`);
  };
  const onlyFields = (object, allowed, path) => {
    for (const key of Object.keys(object)) {
      if (!allowed.includes(key)) warnings.push(`${path}.${key}: is not a field of the file; the reader ignores it, remove it (fields: ${allowed.join(", ")})`);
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
  const kept = Math.min(findings.length, MAX_FINDINGS);
  if (outcome === "pass" && findings.length > 0) {
    errors.push(`stage1.findings: must be empty when stage1.outcome is "pass", has ${findings.length}; with findings the outcome is "problems"`);
  }
  if (outcome === "problems" && Array.isArray(stage1?.findings) && findings.length === 0) {
    errors.push(`stage1.findings: must name at least one finding when stage1.outcome is "problems"; with none the outcome is "pass"`);
  }

  findings.slice(0, MAX_FINDINGS).forEach((finding, index) => {
    const path = `stage1.findings[${index}]`;
    if (!isObject(finding)) {
      errors.push(`${path}: must be an object, got ${show(finding)}`);
      return;
    }
    onlyFields(finding, FINDING_FIELDS, path);
    title(finding.title, `${path}.title`);
    if (finding.repository !== undefined && finding.repository !== null) text(finding.repository, `${path}.repository`);
    text(finding.file, `${path}.file`);
    if (finding.line !== null && (!Number.isInteger(finding.line) || finding.line < 1)) {
      errors.push(`${path}.line: must be a positive whole number (one-based), or null for the whole file, got ${show(finding.line)}`);
    }
    member(finding.kind, KINDS, `${path}.kind`);
    member(finding.severity, SEVERITIES, `${path}.severity`);
    const reason = finding.criticalReason;
    if (reason !== undefined && reason !== null) {
      member(reason, CRITICAL_REASONS, `${path}.criticalReason`);
      if (SEVERITIES.includes(finding.severity) && finding.severity !== "critical") {
        errors.push(`${path}.criticalReason: only goes with severity "critical", this is ${show(finding.severity)}; remove it`);
      }
    } else if (finding.severity === "critical") {
      warnings.push(`${path}.criticalReason: a critical finding names one of ${oneOf(CRITICAL_REASONS)}; the reader takes it as none`);
    }
    text(finding.what, `${path}.what`);
    text(finding.why, `${path}.why`);
    text(finding.fix, `${path}.fix`);
  });

  const stage2 = review.stage2;
  // The api reads an omitted stage2 as null.
  if (outcome === "problems" && (stage2 === undefined || stage2 === null)) {
    warnings.push(`stage2: is missing with problems found; write it with "harnessGaps" and "plainMistakes", and when there is no gap say why in "noGapWhy"`);
  }
  if (stage2 !== undefined && stage2 !== null) {
    if (outcome === "pass") {
      errors.push(`stage2: must be null when stage1.outcome is "pass"`);
    }
    if (!isObject(stage2)) {
      errors.push(`stage2: must be null or an object with "harnessGaps" and "plainMistakes", got ${show(stage2)}`);
    } else {
      onlyFields(stage2, ["harnessGaps", "plainMistakes", "noGapWhy"], "stage2");
      if (stage2.noGapWhy !== undefined && stage2.noGapWhy !== null) {
        text(stage2.noGapWhy, "stage2.noGapWhy");
      } else if (Array.isArray(stage2.harnessGaps) && stage2.harnessGaps.length === 0) {
        warnings.push("stage2.noGapWhy: says why no change of the harness is proposed when harnessGaps is empty; the reader takes it as none given");
      }
      if (!Array.isArray(stage2.harnessGaps)) {
        errors.push(`stage2.harnessGaps: must be an array (empty when there is no gap), got ${show(stage2.harnessGaps)}`);
      } else {
        if (stage2.harnessGaps.length > MAX_GAPS) {
          warnings.push(`stage2.harnessGaps: has ${stage2.harnessGaps.length}; the reader keeps ${MAX_GAPS} and cuts the rest`);
        }
        stage2.harnessGaps.slice(0, MAX_GAPS).forEach((gap, index) => {
          const path = `stage2.harnessGaps[${index}]`;
          if (!isObject(gap)) {
            errors.push(`${path}: must be an object, got ${show(gap)}`);
            return;
          }
          onlyFields(gap, GAP_FIELDS, path);
          title(gap.title, `${path}.title`);
          list(gap.prevents, `${path}.prevents`, "finding numbers", (number, at) => {
            if (!Number.isInteger(number) || number < 1) {
              warnings.push(`${at}: must be a finding's position counted from 1, got ${show(number)}`);
            } else if (number > kept) {
              warnings.push(`${at}: is ${number}, past the ${kept} findings`);
            } else if (Array.isArray(stage2.plainMistakes) && stage2.plainMistakes.includes(number)) {
              warnings.push(`${at}: finding ${number} is also in plainMistakes; a finding a gap prevents is no plain mistake`);
            }
          });
          list(gap.repeats, `${path}.repeats`, "issue identifiers", (issue, at) => {
            if (typeof issue !== "string" || issue.trim() === "") {
              warnings.push(`${at}: must be an issue's identifier such as "EVE-876", got ${show(issue)}`);
            }
          });
          text(gap.repository, `${path}.repository`);
          text(gap.harnessFile, `${path}.harnessFile`);
          member(gap.kind, GAP_KINDS, `${path}.kind`);
          if (!Array.isArray(gap.evidence)) {
            errors.push(`${path}.evidence: must be an array (a run or trace id, a round question number; empty when there is none), got ${show(gap.evidence)}`);
          } else {
            if (gap.evidence.length > MAX_EVIDENCE) {
              warnings.push(`${path}.evidence: has ${gap.evidence.length}; the reader keeps ${MAX_EVIDENCE} and cuts the rest`);
            }
            gap.evidence.slice(0, MAX_EVIDENCE).forEach((item, at) => {
              if (typeof item !== "number") text(item, `${path}.evidence[${at}]`);
            });
          }
          text(gap.proposal, `${path}.proposal`);
        });
      }
      if (!Array.isArray(stage2.plainMistakes)) {
        errors.push(`stage2.plainMistakes: must be an array of finding numbers (empty when there are none), got ${show(stage2.plainMistakes)}`);
      } else {
        stage2.plainMistakes.forEach((number, index) => {
          const path = `stage2.plainMistakes[${index}]`;
          if (!Number.isInteger(number) || number < 1) {
            errors.push(`${path}: must be a finding's position counted from 1, got ${show(number)}`);
          } else if (number > kept) {
            warnings.push(`${path}: is ${number}, past the ${kept} findings; the reader drops it`);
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
  if (raw.length > MAX_FILE_CHARS) {
    console.error(`${path}: is ${raw.length} characters; the reader refuses a file over ${MAX_FILE_CHARS}`);
    return 1;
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
