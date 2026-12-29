import { DEFAULT_SCHOOL_INFO, SEED_LIBRETAS } from '../data/curriculum';
import { DIRECTORY_SCHOOLS } from '../data/directory';
import { LibretaRecord, SchoolInfo } from '../types/libreta';

const LIBRETAS_KEY = 'libreta_escolar_records_v2';
const SCHOOL_KEY = 'libreta_escolar_school_v1';

export function loadSavedLibretas(): LibretaRecord[] {
  try {
    const raw = localStorage.getItem(LIBRETAS_KEY);
    if (!raw) {
      localStorage.setItem(LIBRETAS_KEY, JSON.stringify(SEED_LIBRETAS));
      return SEED_LIBRETAS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SEED_LIBRETAS;
    }
    return (parsed as LibretaRecord[]).map((rec) => ({
      ...rec,
      student: {
        ...rec.student,
        anioEscolaridad: rec.student.anioEscolaridad
          .replace(/\s+"[ABC]"$/i, '')
          .trim(),
      },
    }));
  } catch {
    return SEED_LIBRETAS;
  }
}

export function persistLibretas(records: LibretaRecord[]): void {
  try {
    localStorage.setItem(LIBRETAS_KEY, JSON.stringify(records));
  } catch {
    // Storage quota exceeded or unavailable
  }
}

export function loadSchoolInfo(): SchoolInfo {
  const baseSchool = DIRECTORY_SCHOOLS[0] ?? DEFAULT_SCHOOL_INFO;
  try {
    const raw = localStorage.getItem(SCHOOL_KEY);
    if (!raw) {
      return { ...baseSchool };
    }
    const parsed = JSON.parse(raw);
    const merged = { ...baseSchool, ...parsed };
    if (
      !merged.nombreDirector ||
      !merged.nombreDirector.trim() ||
      merged.nombreDirector.trim().toUpperCase() === 'JHON HILTON SEJAS BRAVO'
    ) {
      merged.nombreDirector = DEFAULT_SCHOOL_INFO.nombreDirector;
    }
    return merged;
  } catch {
    return { ...baseSchool };
  }
}

const SCHOOLS_LIST_KEY = 'libreta_escolar_schools_list_v1';

export function loadSchoolsList(): SchoolInfo[] {
  const directoryMap = new Map<string, SchoolInfo>();
  for (const sch of DIRECTORY_SCHOOLS) {
    directoryMap.set(sch.unidadEducativa.trim().toUpperCase(), { ...sch });
  }
  try {
    const raw = localStorage.getItem(SCHOOLS_LIST_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item &&
            typeof item === 'object' &&
            typeof item.unidadEducativa === 'string' &&
            item.unidadEducativa.trim() !== ''
          ) {
            const key = item.unidadEducativa.trim().toUpperCase();
            if (directoryMap.has(key)) {
              const merged: SchoolInfo = {
                ...directoryMap.get(key)!,
                ...item,
              };
              if (
                !merged.nombreDirector ||
                !merged.nombreDirector.trim() ||
                merged.nombreDirector.trim().toUpperCase() === 'JHON HILTON SEJAS BRAVO'
              ) {
                merged.nombreDirector = DEFAULT_SCHOOL_INFO.nombreDirector;
              }
              directoryMap.set(key, merged);
            }
          }
        }
      }
    }
  } catch {
    // Fall back to configured directory list
  }
  return Array.from(directoryMap.values());
}

export function persistSchoolsList(schools: SchoolInfo[]): void {
  try {
    localStorage.setItem(SCHOOLS_LIST_KEY, JSON.stringify(schools));
  } catch {
    // Storage unavailable
  }
}

export function persistSchoolInfo(school: SchoolInfo): void {
  try {
    localStorage.setItem(SCHOOL_KEY, JSON.stringify(school));
  } catch {
    // Storage unavailable
  }
}

export function exportLibretasJson(records: LibretaRecord[]): void {
  const blob = new Blob([JSON.stringify(records, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `libretas_escolares_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedLibretas(jsonText: string): LibretaRecord[] {
  const parsed = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('El archivo debe contener una lista de libretas.');
  }
  return parsed.filter(
    (item): item is LibretaRecord =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      item.student &&
      typeof item.student.apellidosNombres === 'string' &&
      item.grades &&
      typeof item.grades === 'object'
  );
}
