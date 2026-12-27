import * as z from "zod";
import { ListType } from "@/lib/types";

export const createListSchema = z.object({
  name: z
    .string()
    .min(1, "List name is required")
    .min(3, "List name must be at least 3 characters")
    .max(100, "List name must be less than 100 characters")
    .trim(),
  description: z
    .string()
    .max(500, "Description must be less than 500 characters")
    .optional(),
  listType: z.nativeEnum(ListType),
});
