import { createServerFn } from "@tanstack/react-start";
import { generateAdvice, type AdviceInput, type AdviceResult } from "@/lib/advice.server";

export type { AdviceResult };

export const fetchAdvice = createServerFn({ method: "POST" })
  .inputValidator((data: AdviceInput) => data)
  .handler(async ({ data }): Promise<AdviceResult> => generateAdvice(data));
