import { SCHOOL_SLUGS } from "@juviki/core/schools";
import { z } from "zod";

/** The schools that can receive forms; matches the database check. */
export const schoolSlugSchema = z.enum(SCHOOL_SLUGS);

const optionalEmail = z.union([z.literal(""), z.email().max(255)]);

export const enquirySchema = z.object({
  parent_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(30),
  email: optionalEmail,
  message: z.string().trim().min(5).max(2000),
});

export const applicationSchema = z.object({
  child_name: z.string().trim().min(2).max(100),
  date_of_birth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((v) => {
      const t = Date.parse(v);
      return !Number.isNaN(t) && t < Date.now() && t > Date.parse("2005-01-01");
    }),
  gender: z.enum(["girl", "boy"]),
  class_applying: z.string().min(1).max(40),
  previous_school: z.string().trim().max(150),
  parent_name: z.string().trim().min(2).max(100),
  relationship: z.string().min(2).max(40),
  phone: z.string().trim().min(7).max(30),
  email: optionalEmail,
  address: z.string().trim().min(2).max(300),
  notes: z.string().trim().max(2000),
});

/** Names of the fields that failed, for showing a message under each. */
export function failedFields(error: z.ZodError): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string") out[key] = true;
  }
  return out;
}
