// One Spreadsheet Formula That Saves an Hour (program/v1).
//
// Google Sheets reconciliation that counts duplicates correctly.
// The usual VLOOKUP or COUNTIF(bank, id) > 0 test is the trap: if
// the ledger holds INV-2 twice and the bank holds it once, both
// ledger copies look matched and the duplicate charge hides. The
// formula instead numbers each ledger row with MAP + SEQUENCE and,
// for row n, counts how many times its ID has occurred in the
// ledger up to and including that row: COUNTIF over the expanding
// range OFFSET($A$2, 0, 0, n), which is exactly A2:A(1+n). A row
// is kept by FILTER only when that running occurrence count beats
// the ID's total count in the bank column D, so the first INV-2
// (occurrence 1 vs bank 1) drops out and the second (2 vs 1) is
// flagged with its amount carried along from column B. Blank IDs
// are skipped by the AND(id<>"", ...) guard, bank-only IDs never
// appear (the check is one-way; swap the A and D ranges to run it
// backwards), and when nothing is unmatched FILTER returns #N/A,
// which the checklist reframes as "all matched", not an error.
//
// The example was simulated row by row before writing this: the
// ledger INV-1, INV-2, INV-2, INV-3 against bank INV-1, INV-2,
// INV-4 returns exactly INV-2|50 and INV-3|75. Edge cases checked
// the same way: a triple duplicate against one bank copy flags
// the 2nd and 3rd rows with their own amounts, excess bank copies
// show nothing, a blank-ID row with an amount is skipped, and
// COUNTIF matching is case-insensitive in Sheets.
//
// Node standard library only, deterministic, no network: validate
// the 1-1000 character gate and the four required parts (formula,
// example, when-to-use, checklist), then write the entry to
// $MAKEFUN_OUTPUT_DIR or /output.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const entry = [
  "GOOGLE SHEETS: ledger rows missing from the bank, duplicates counted right. VLOOKUP/COUNTIF>0 calls both identical charges matched; this flags the excess copy.",
  "Paste in F2 (row 1=headers; A2:B=Ledger ID,Amount; D2:D=Bank IDs):",
  "=FILTER(A2:B,MAP(A2:A,SEQUENCE(ROWS(A2:A)),LAMBDA(id,n,AND(id<>\"\",COUNTIF(OFFSET($A$2,0,0,n),id)>COUNTIF($D$2:$D,id)))))",
  "Example Ledger: INV-1|50, INV-2|50, INV-2|50, INV-3|75. Bank: INV-1, INV-2, INV-4.",
  "Returns F2:G3: INV-2|50, INV-3|75 (2nd INV-2 lacks a 2nd bank match; bank-only INV-4 not shown).",
  "Use when: reconciling invoices/payments/charges vs a bank or processor export, not ticking rows by hand.",
  "Check: #N/A=all matched, not an error; keep F2:G below/right empty or spill=#REF!; one-way only: swap A/D ranges for bank-only rows; no notes below data (whole columns read, blank IDs skipped); keep ID formats consistent (text 001 vs number 1); same ID, different amounts: excess later row shows; over ~5,000 rows cap A2:A and D2:D at same end row or it slows.",
].join("\n");

const count = [...entry].length;
if (!entry.trim()) throw new Error("blank entry");
if (count > 1000) throw new Error(`${count} characters, over the 1000 limit`);
for (const part of ["GOOGLE SHEETS:", "=FILTER(A2:B,MAP(", "Example Ledger:", "Returns F2:G3:", "Use when:", "Check:"]) {
  if (!entry.includes(part)) throw new Error(`missing part ${part}`);
}
// Revision: guard the copy-paste formula itself — balanced
// parentheses and the expanding-range anchor must survive any edit.
const formula = entry.split("\n")[2];
const opens = [...formula].filter((c) => c === "(").length;
const closes = [...formula].filter((c) => c === ")").length;
if (opens !== closes) throw new Error(`unbalanced formula: ${opens} ( vs ${closes} )`);
if (!formula.includes("OFFSET($A$2,0,0,n)")) throw new Error("expanding-range anchor missing");
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(destination, { recursive: true });
writeFileSync(join(destination, "entry.txt"), entry, "utf8");
console.log(`wrote ${count} characters to ${join(destination, "entry.txt")}`);
