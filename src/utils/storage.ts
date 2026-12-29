import { DEFAULT_SCHOOL_INFO, SEED_LIBRETAS } from '../data/curriculum';
import { DIRECTORY_SCHOOLS } from '../data/directory';
import { LibretaRecord, SchoolInfo } from '../types/libreta';

const LIBRETAS_KEY = 'libreta_escolar_records_v2';
const SCHOOL_KEY = 'libreta_escolar_school_v1';
const SCHOOLS_LIST_KEY = 'libreta_escolar_schools_list_v1';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeCourseLabel(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+"[ABC]"$/i, '').trim();
}

function normalizeDirectorName(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_SCHOOL_INFO.nombreDirector;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toUpperCase() === 'JHON HILTON SEJAS BRAVO') {
    return DEFAULT_SCHOOL_INFO.nombreDirector;
  }
  return trimmed;
}

function normalizeSchool(raw: unknown, fallback: SchoolInfo): SchoolInfo {
  if (!isPlainObject(raw)) {
    return { ...fallback };
  }
  const merged: SchoolInfo = {
    unidadEducativa:
      typeof raw.unidadEducativa === 'string' && raw.unidadEducativa.trim()
        ? raw.unidadEducativa
        : fallback.unidadEducativa,
    distritoEducativo:
      typeof raw.distritoEducativo === 'string'
        ? raw.distritoEducativo
        : fallback.distritoEducativo,
    turno: typeof raw.turno === 'string' ? raw.turno : fallback.turno,
    departamento:
      typeof raw.departamento === 'string'
        ? raw.departamento
        : fallback.departamento,
    dependencia:
      typeof raw.dependencia === 'string'
        ? raw.dependencia
        : fallback.dependencia,
    gestion: typeof raw.gestion === 'string' ? raw.gestion : fallback.gestion,
    nombreMaestro:
      typeof raw.nombreMaestro === 'string'
        ? raw.nombreMaestro
        : fallback.nombreMaestro,
    nombreDirector: normalizeDirectorName(raw.nombreDirector),
  };
  return merged;
}

function normalizeRecord(raw: unknown): LibretaRecord | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null;
  if (!isPlainObject(raw.student)) return null;
  if (typeof raw.student.apellidosNombres !== 'string') return null;
  if (!isPlainObject(raw.grades)) return null;

  const baseSchool = DIRECTORY_SCHOOLS[0] ?? DEFAULT_SCHOOL_INFO;
  return {
    id: raw.id,
    school: normalizeSchool(raw.school, baseSchool),
    student: {
      codigoRude:
        typeof raw.student.codigoRude === 'string' ? raw.student.codigoRude : '',
      apellidosNombres: raw.student.apellidosNombres,
      anioEscolaridad: normalizeCourseLabel(raw.student.anioEscolaridad),
    },
    grades: raw.grades as LibretaRecord['grades'],
    informePromocion:
      typeof raw.informePromocion === 'string' ? raw.informePromocion : '',
    informePersonalizado: Boolean(raw.informePersonalizado),
    promedioGeneral:
      typeof raw.promedioGeneral === 'number' &&
      Number.isFinite(raw.promedioGeneral)
        ? raw.promedioGeneral
        : 0,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt
        ? raw.updatedAt
        : new Date().toISOString(),
    creadoPor: typeof raw.creadoPor === 'string' ? raw.creadoPor : undefined,
    actualizadoPor:
      typeof raw.actualizadoPor === 'string' ? raw.actualizadoPor : undefined,
  };
}

export function loadSavedLibretas(): LibretaRecord[] {
  try {
    const raw = localStorage.getItem(LIBRETAS_KEY);
    if (!raw) {
      localStorage.setItem(LIBRETAS_KEY, JSON.stringify(SEED_LIBRETAS));
      return SEED_LIBRETAS;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return SEED_LIBRETAS;
    }
    return parsed
      .map((item) => normalizeRecord(item))
      .filter((rec): rec is LibretaRecord => rec !== null);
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
    const parsed: unknown = JSON.parse(raw);
    return normalizeSchool(parsed, baseSchool);
  } catch {
    return { ...baseSchool };
  }
}

export function loadSchoolsList(): SchoolInfo[] {
  const directoryMap = new Map<string, SchoolInfo>();
  for (const sch of DIRECTORY_SCHOOLS) {
    directoryMap.set(sch.unidadEducativa.trim().toUpperCase(), { ...sch });
  }
  try {
    const raw = localStorage.getItem(SCHOOLS_LIST_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            isPlainObject(item) &&
            typeof item.unidadEducativa === 'string' &&
            item.unidadEducativa.trim() !== ''
          ) {
            const key = item.unidadEducativa.trim().toUpperCase();
            if (directoryMap.has(key)) {
              directoryMap.set(
                key,
                normalizeSchool(item, directoryMap.get(key)!)
              );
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
  const parsed: unknown = JSON.parse(jsonText);
  if (!Array.isArray(parsed)) {
    throw new Error('El archivo debe contener una lista de libretas.');
  }
  return parsed
    .map((item) => normalizeRecord(item))
    .filter((rec): rec is LibretaRecord => rec !== null);
}
