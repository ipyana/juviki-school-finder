import {
  BUILT_IN_SCHOOLS,
  findSchool,
  type ManagedSchool,
  type SchoolSlug,
} from "@juviki/core/schools";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "juviki-portal-school";

const SchoolScopeContext = createContext<{
  /** The school being worked on. */
  school: SchoolSlug;
  /** Its details, which its website's built-in content is made from. */
  details: ManagedSchool;
  /** Every school this person holds a role at; for super admins all of them, hidden ones too. */
  schools: ManagedSchool[];
  setSchool: (school: SchoolSlug) => void;
} | null>(null);

/** Stands in for people without any role, who see none of the pages that use it. */
const NO_SCHOOL: ManagedSchool = {
  ...BUILT_IN_SCHOOLS[0]!,
  isPublished: true,
  wasPublished: true,
};

/**
 * The school the portal is working on, like a project switcher. Only schools the person holds a
 * role in can be chosen; the choice is remembered on this computer.
 */
export function SchoolScopeProvider({
  schools,
  children,
}: {
  schools: ManagedSchool[];
  children: ReactNode;
}) {
  const [chosen, setChosen] = useState<SchoolSlug | null>(null);

  useEffect(() => setChosen(window.localStorage.getItem(STORAGE_KEY)), []);

  const setSchool = useCallback((next: SchoolSlug) => {
    setChosen(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo(() => {
    // The chosen school may be gone, or no longer theirs.
    const details = findSchool(schools, chosen ?? undefined) ?? schools[0] ?? NO_SCHOOL;
    return { school: details.slug, details, schools, setSchool };
  }, [schools, chosen, setSchool]);

  return <SchoolScopeContext.Provider value={value}>{children}</SchoolScopeContext.Provider>;
}

export function useSchoolScope() {
  const value = useContext(SchoolScopeContext);
  if (!value) throw new Error("useSchoolScope must be used inside SchoolScopeProvider");
  return value;
}

/** Turns a slug into the school's name. A deleted school keeps its slug, in the activity log. */
export function useSchoolName() {
  const { schools } = useSchoolScope();
  return (slug: string) => findSchool(schools, slug)?.name ?? slug;
}
