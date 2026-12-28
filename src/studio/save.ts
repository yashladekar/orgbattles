import { loadProduct } from "./products";
import type { StudioSave } from "@/types/studio";
import { briefs, decodePlan, blankSave, deliver } from "./workshop";
export const saveKey = "orgbattles.studio.v1";
export function restore(raw: string | null): StudioSave {
  let book = blankSave();
  try {
    const input = JSON.parse(raw ?? "null");
    if (
      !Array.isArray(input?.portfolio) ||
      !Array.isArray(input.drafts) ||
      !Array.isArray(input.templates)
    )
      return book;
    for (let i = 0; i < briefs.length; i++) {
      const p = decodePlan(input.portfolio[i]?.plan, i);
      if (p) book = deliver(book, i, p);
    }
    book.product = loadProduct(input.product);
    book.drafts = book.drafts.map(
      (d, i) => decodePlan(input.drafts[i], i) ?? d,
    );
    for (const row of input.templates.slice(0, 8)) {
      const plan = decodePlan(row, 2);
      if (plan) book.templates.push(plan);
    }
  } catch {
    return blankSave();
  }
  return book;
}
