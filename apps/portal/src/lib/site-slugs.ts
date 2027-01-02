import { SCHOOL_SLUG_MAX, SLUG_PATTERN } from "@juviki/core/schools";
import { z } from "zod";

/*
 * What the short names of sites look like when the browser sends one. Which of them someone may
 * touch is checked against their roles afterwards, and the database refuses a school it lacks.
 */

/** A school's site, or "group" for the main JUVIKI Schools site (super admins only). */
export const siteScopeSchema = z.string().max(SCHOOL_SLUG_MAX).regex(SLUG_PATTERN);

export const schoolSlugSchema = siteScopeSchema.refine((slug) => slug !== "group");
