import { SCHOOL_SLUGS, type SchoolSlug } from "@juviki/core/schools";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

const STORAGE_KEY = "juviki-portal-school";

const SchoolScopeContext = createContext<{
  school: SchoolSlug;
  schools: SchoolSlug[];
  setSchool: (school: SchoolSlug) => void;
} | null>(null);

/**
 * The school the portal is working on, like a project switcher. Only schools the person holds a
 * role in can be chosen; the choice is remembered on this computer.
 */
export function SchoolScopeProvider({
  schools,
  children,
}: {
  schools: SchoolSlug[];
  children: ReactNode;
}) {
  const allowed = schools.length > 0 ? schools : [SCHOOL_SLUGS[0]];
  const [school, setSchoolState] = useState<SchoolSlug>(allowed[0]!);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && (allowed as string[]).includes(saved)) setSchoolState(saved as SchoolSlug);
    // Only on first load; later changes come through setSchool.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSchool = useCallback((next: SchoolSlug) => {
    setSchoolState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  return (
    <SchoolScopeContext.Provider value={{ school, schools: allowed, setSchool }}>
      {children}
    </SchoolScopeContext.Provider>
  );
}

export function useSchoolScope() {
  const value = useContext(SchoolScopeContext);
  if (!value) throw new Error("useSchoolScope must be used inside SchoolScopeProvider");
  return value;
}
