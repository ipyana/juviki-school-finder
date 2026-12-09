import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const schoolInput = z.object({ school: z.enum(["riverside", "makambako"]) });

type ContentRow = Database["public"]["Tables"]["school_content"]["Row"];
type NewsRow = Database["public"]["Tables"]["news_posts"]["Row"];
type FeeRow = Database["public"]["Tables"]["fee_items"]["Row"];
type PhotoRow = Database["public"]["Tables"]["gallery_photos"]["Row"];

export interface PublicSchoolContent {
  admissions: ContentRow | null;
  news: NewsRow[];
  fees: FeeRow[];
  photos: (PhotoRow & { signedUrl: string | null })[];
}

export const getPublicSchoolContent = createServerFn({ method: "GET" })
  .inputValidator(schoolInput)
  .handler(async ({ data }): Promise<PublicSchoolContent> => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const supabasePublic = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(init?.headers);
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const [contentResult, newsResult, feesResult, photosResult] = await Promise.all([
      supabasePublic
        .from("school_content")
        .select("*")
        .eq("school", data.school)
        .eq("section", "admissions")
        .maybeSingle(),
      supabasePublic
        .from("news_posts")
        .select("*")
        .eq("school", data.school)
        .eq("is_published", true)
        .order("published_on", { ascending: false })
        .limit(6),
      supabasePublic
        .from("fee_items")
        .select("*")
        .eq("school", data.school)
        .eq("is_published", true)
        .order("sort_order")
        .order("created_at"),
      supabasePublic
        .from("gallery_photos")
        .select("*")
        .eq("school", data.school)
        .eq("is_published", true)
        .order("sort_order")
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

    for (const result of [contentResult, newsResult, feesResult, photosResult]) {
      if (result.error) throw result.error;
    }

    const photos = await Promise.all(
      (photosResult.data ?? []).map(async (photo) => {
        const { data: signed, error } = await supabasePublic.storage
          .from("school-photos")
          .createSignedUrl(photo.storage_path, 3600);
        return { ...photo, signedUrl: error ? null : signed.signedUrl };
      }),
    );

    return {
      admissions: contentResult.data,
      news: newsResult.data ?? [],
      fees: feesResult.data ?? [],
      photos,
    };
  });
