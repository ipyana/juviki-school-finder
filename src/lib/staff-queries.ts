import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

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
