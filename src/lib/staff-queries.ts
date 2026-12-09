import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import type { SchoolSlug } from "@/lib/schools";

export type CmsContent = {
  admissions: Database["public"]["Tables"]["school_content"]["Row"] | null;
  news: Database["public"]["Tables"]["news_posts"]["Row"][];
  fees: Database["public"]["Tables"]["fee_items"]["Row"][];
  photos: (Database["public"]["Tables"]["gallery_photos"]["Row"] & {
    signedUrl: string | null;
  })[];
};

// Row-level security returns rows only to staff; other signed-in accounts get empty lists.
export const isStaffQuery = (userId: string) =>
  queryOptions({
    queryKey: ["staff", "is-staff", userId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

export const applicationsQuery = queryOptions({
  queryKey: ["staff", "applications"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return data;
  },
});

export const enquiriesQuery = queryOptions({
  queryKey: ["staff", "enquiries"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("enquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    return data;
  },
});

export const cmsContentQuery = (school: SchoolSlug) =>
  queryOptions({
    queryKey: ["staff", "cms", school],
    queryFn: async (): Promise<CmsContent> => {
      const [contentResult, newsResult, feesResult, photosResult] = await Promise.all([
        supabase
          .from("school_content")
          .select("*")
          .eq("school", school)
          .eq("section", "admissions")
          .maybeSingle(),
        supabase
          .from("news_posts")
          .select("*")
          .eq("school", school)
          .order("published_on", { ascending: false }),
        supabase
          .from("fee_items")
          .select("*")
          .eq("school", school)
          .order("sort_order")
          .order("created_at"),
        supabase
          .from("gallery_photos")
          .select("*")
          .eq("school", school)
          .order("sort_order")
          .order("created_at", { ascending: false }),
      ]);

      for (const result of [contentResult, newsResult, feesResult, photosResult]) {
        if (result.error) throw result.error;
      }

      const photos = await Promise.all(
        (photosResult.data ?? []).map(async (photo) => {
          const { data: signed, error } = await supabase.storage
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
    },
  });
