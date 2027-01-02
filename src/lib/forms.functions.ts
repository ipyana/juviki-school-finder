import { createServerFn } from "@tanstack/react-start";
import { applicationSchema, enquirySchema, schoolSlugSchema } from "@/lib/form-schemas";

/** Forms are only for schools visitors can see. */
async function requirePublicSchool(school: string) {
  const { isSitePublic } = await import("@juviki/core/sites.server");
  if (!(await isSitePublic(school))) throw new Error("This school does not take forms.");
}

/** Saves a parent's question for a school office. */
export const submitEnquiry = createServerFn({ method: "POST" })
  .validator(enquirySchema.extend({ school: schoolSlugSchema }))
  .handler(async ({ data }) => {
    await requirePublicSchool(data.school);
    const { getDb, schema } = await import("@juviki/core/db.server");
    await getDb()
      .insert(schema.enquiries)
      .values({
        school: data.school,
        parentName: data.parent_name,
        phone: data.phone,
        email: data.email || null,
        message: data.message,
      });
    return { ok: true as const };
  });

/** Saves an online application for a place. */
export const submitApplication = createServerFn({ method: "POST" })
  .validator(applicationSchema.extend({ school: schoolSlugSchema }))
  .handler(async ({ data }) => {
    await requirePublicSchool(data.school);
    const { getDb, schema } = await import("@juviki/core/db.server");
    await getDb()
      .insert(schema.applications)
      .values({
        school: data.school,
        childName: data.child_name,
        dateOfBirth: data.date_of_birth,
        gender: data.gender,
        classApplying: data.class_applying,
        previousSchool: data.previous_school || null,
        parentName: data.parent_name,
        relationship: data.relationship,
        phone: data.phone,
        email: data.email || null,
        address: data.address,
        notes: data.notes || null,
      });
    return { ok: true as const };
  });
