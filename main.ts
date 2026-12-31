// First to pass: CSV column count (make.fun)
// Reads the only file in /input (<id>.in) and writes /output/<id>.out
// with one field count per input line.
//
// Rules implemented:
// - A line's field count is the number of commas outside double
//   quotes, plus one. An empty line therefore has one field.
// - A double quote anywhere toggles the in-quotes state.
// - Inside quotes, two consecutive double quotes ("") are an escaped
//   quote: the state does not change and both are consumed.
// - An unclosed quote stays in effect until the end of its line;
//   the state resets at the start of the next line.
// - Backslashes, single quotes, semicolons and full-width characters
//   have no special meaning. Only LF (byte 10) separates lines.
// - A trailing newline ends the last line (no extra empty line);
//   empty input produces empty output.
//
// The scan is a single linear pass over the raw bytes, so it handles
// the stated limits (500k lines / 12 MB) easily and never mangles
// non-ASCII content.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const inputName = readdirSync(inputDir).find((name) =>
  name.endsWith(".in"),
);
if (!inputName) process.exit(1);

const data = readFileSync(join(inputDir, inputName));

const LF = 10;
const QUOTE = 34;
const COMMA = 44;

const counts: number[] = [];
let fields = 1;
let inQuotes = false;
let lineHasBytes = false;

for (let i = 0; i < data.length; i++) {
  const byte = data[i];
  if (byte === LF) {
    counts.push(fields);
    fields = 1;
    inQuotes = false;
    lineHasBytes = false;
  } else {
    lineHasBytes = true;
    if (byte === QUOTE) {
      if (inQuotes && data[i + 1] === QUOTE) {
        i++; // escaped quote: consume both, state unchanged
      } else {
        inQuotes = !inQuotes;
      }
    } else if (byte === COMMA && !inQuotes) {
      fields++;
    }
  }
}

// A final line without a trailing newline still counts.
if (lineHasBytes) counts.push(fields);

writeFileSync(
  join(outputDir, inputName.slice(0, -3) + ".out"),
  counts.length ? counts.join("\n") + "\n" : "",
);
