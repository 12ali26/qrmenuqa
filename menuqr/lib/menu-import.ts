import type Anthropic from "@anthropic-ai/sdk";
import * as XLSX from "xlsx";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropic } from "@/lib/anthropic";

// ---------- Shape returned to the review screen ----------

export const ImportItemSchema = z.object({
  name: z.string(),
  description: z.string().nullable(),
  price: z.number().nullable(),
});

export const ImportSectionSchema = z.object({
  name: z.string(),
  items: z.array(ImportItemSchema),
});

export const MenuImportSchema = z.object({
  sections: z.array(ImportSectionSchema),
});

export type ParsedImport = z.infer<typeof MenuImportSchema>;

// ---------- File -> plain text / document block ----------

const PDF_TYPES = ["application/pdf"];
const SHEET_EXT = /\.(xlsx|xls|xlsm|ods)$/i;
const CSV_EXT = /\.csv$/i;

function sheetsToText(bytes: Buffer): string {
  const wb = XLSX.read(bytes, { type: "buffer" });
  return wb.SheetNames.map((sheetName) => {
    const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
    return `### Sheet: ${sheetName}\n${csv}`;
  }).join("\n\n");
}

// ---------- Parse ----------

const SYSTEM = `You convert a restaurant's existing menu (a PDF or a spreadsheet export) into structured data.

Rules:
- Return EVERY menu item you can find. Do not skip items and do not invent items that are not in the source.
- Group items into sections. Use the source's own section/category names when present. If the source has no sections, create sensible ones (e.g. Starters, Mains, Sides, Desserts, Drinks).
- "price" is a plain number with no currency symbol or code, or null when no price is shown.
- "description" is the item's description text, or null when there is none.
- Keep names and descriptions verbatim from the source; only fix obvious OCR/formatting noise.`;

/**
 * Send an uploaded menu file to Claude and get back {sections:[{name, items:[...]}]}.
 * PDFs go in as a document block; spreadsheets/CSV are flattened to text first.
 */
export async function parseMenuFile(
  bytes: Buffer,
  mimeType: string,
  filename: string,
): Promise<ParsedImport> {
  const isPdf =
    PDF_TYPES.includes(mimeType) || /\.pdf$/i.test(filename);
  const isSheet = SHEET_EXT.test(filename) || /spreadsheet|excel/i.test(mimeType);
  const isCsv = CSV_EXT.test(filename) || mimeType === "text/csv";

  const client = anthropic();

  const userContent: Anthropic.ContentBlockParam[] = [];
  if (isPdf) {
    userContent.push({
      type: "document",
      source: {
        type: "base64",
        media_type: "application/pdf",
        data: bytes.toString("base64"),
      },
    });
    userContent.push({
      type: "text",
      text: "Extract this menu into the structured format.",
    });
  } else if (isSheet) {
    userContent.push({
      type: "text",
      text: `Here is a spreadsheet export of a menu. Extract it into the structured format.\n\n${sheetsToText(
        bytes,
      )}`,
    });
  } else if (isCsv) {
    userContent.push({
      type: "text",
      text: `Here is a CSV export of a menu. Extract it into the structured format.\n\n${bytes.toString(
        "utf8",
      )}`,
    });
  } else {
    throw new Error(
      "Unsupported file type. Upload a PDF, CSV, or Excel (.xlsx) file.",
    );
  }

  const response = await client.messages.parse({
    model: "claude-opus-5",
    // The client splits large PDFs into ~2-page chunks, so each call is small.
    // 12k stays well under the SDK's non-streaming ceiling (~21.3k).
    max_tokens: 12000,
    // Low effort: this is straight extraction, not reasoning — keeps each call
    // fast enough to finish inside the serverless time limit.
    system: SYSTEM,
    messages: [{ role: "user", content: userContent }],
    output_config: {
      format: zodOutputFormat(MenuImportSchema),
      effort: "low",
    },
  });

  if (response.stop_reason === "refusal") {
    throw new Error("The model declined to process this file.");
  }
  if (!response.parsed_output) {
    throw new Error(
      "Couldn't read a menu out of that file. Try a clearer PDF or a spreadsheet.",
    );
  }
  return response.parsed_output;
}
