import { ALL_AREAS, ALL_UNIQUE_AREAS, getAreasForCourse } from '../data/curriculum';
import {
  CurriculumArea,
  GradesMap,
  StudentInfo,
  TrimesterGrades,
  ValidationError,
  ValuationBand,
} from '../types/libreta';

export const PASSING_GRADE = 51;
export const MIN_GENERAL_PROMOTION_AVG = 61;

const UNIDADES = [
  'CERO',
  'UNO',
  'DOS',
  'TRES',
  'CUATRO',
  'CINCO',
  'SEIS',
  'SIETE',
  'OCHO',
  'NUEVE',
  'DIEZ',
  'ONCE',
  'DOCE',
  'TRECE',
  'CATORCE',
  'QUINCE',
  'DIECISÉIS',
  'DIECISIETE',
  'DIECIOCHO',
  'DIECINUEVE',
  'VEINTE',
  'VEINTIUNO',
  'VEINTIDÓS',
  'VEINTITRÉS',
  'VEINTICUATRO',
  'VEINTICINCO',
  'VEINTISÉIS',
  'VEINTISIETE',
  'VEINTIOCHO',
  'VEINTINUEVE',
];

const DECENAS = [
  '',
  'DIEZ',
  'VEINTE',
  'TREINTA',
  'CUARENTA',
  'CINCUENTA',
  'SESENTA',
  'SETENTA',
  'OCHENTA',
  'NOVENTA',
];

/**
 * Converts an integer from 0 to 100 into uppercase Spanish words
 * suitable for the official Bolivian Libreta Escolar Literal column.
 */
export function numeroALetras(valor: number): string {
  if (!Number.isFinite(valor)) {
    return 'CERO';
  }
  const n = Math.min(100, Math.max(0, Math.round(valor)));
  if (n < 30) {
    return UNIDADES[n];
  }
  if (n === 100) {
    return 'CIEN';
  }
  const decena = Math.floor(n / 10);
  const unidad = n % 10;
  if (unidad === 0) {
    return DECENAS[decena];
  }
  return `${DECENAS[decena]} Y ${UNIDADES[unidad]}`;
}

export function createEmptyGrades(areas: CurriculumArea[] = ALL_UNIQUE_AREAS): GradesMap {
  const map: GradesMap = {};
  for (const area of areas) {
    map[area.id] = { t1: 0, t2: 0, t3: 0 };
  }
  return map;
}

export function ensureGradesForAreas(existing: GradesMap, areas: CurriculumArea[]): GradesMap {
  const next: GradesMap = { ...existing };
  for (const area of areas) {
    if (!next[area.id]) {
      next[area.id] = { t1: 0, t2: 0, t3: 0 };
    }
  }
  return next;
}

export function sanitizeGradeInput(raw: string): number {
  if (raw.trim() === '') {
    return 0;
  }
  const normalized = raw.trim().replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return 0;
  }
  return Math.round(Math.min(100, Math.max(0, parsed)));
}

/**
 * Parses clipboard text copied from Excel, Google Sheets, Word, or plain lists
 * into a 2D numeric matrix (rows x columns) clamped to 0–100.
 */
export function parseClipboardGrades(text: string): number[][] {
  const cleaned = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const rawLines = cleaned.split('\n');
  // Remove trailing completely empty lines commonly appended by spreadsheets
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') {
    rawLines.pop();
  }
  if (rawLines.length === 0) {
    return [];
  }

  return rawLines.map((line) => {
    let cells: string[];
    if (line.includes('\t')) {
      cells = line.split('\t');
    } else if (line.includes(';')) {
      cells = line.split(';');
    } else if (/^\s*\d+(?:\.\d+)?(?:\s*,\s*\d+(?:\.\d+)?)+\s*$/.test(line)) {
      cells = line.split(',');
    } else {
      const trimmed = line.trim();
      // Support space-separated numbers when multiple integers exist on one line
      if (/^\d+(?:\.\d+)?(?:\s+\d+(?:\.\d+)?)+$/.test(trimmed)) {
        cells = trimmed.split(/\s+/);
      } else {
        cells = [trimmed];
      }
    }
    return cells.map((cell) => sanitizeGradeInput(cell));
  });
}

export function calcularPromedioMateria(notas?: TrimesterGrades): number {
  if (!notas) {
    return 0;
  }
  const sum = notas.t1 + notas.t2 + notas.t3;
  return Math.round(sum / 3);
}

export function calcularPromedioGeneral(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): number {
  if (areas.length === 0) {
    return 0;
  }
  const total = areas.reduce((acc, area) => {
    return acc + calcularPromedioMateria(grades[area.id]);
  }, 0);
  return Math.round(total / areas.length);
}

export function hasAnyEnteredGrade(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): boolean {
  return areas.some((area) => {
    const g = grades[area.id];
    return g && (g.t1 > 0 || g.t2 > 0 || g.t3 > 0);
  });
}

export function getFailedAreas(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): CurriculumArea[] {
  if (!hasAnyEnteredGrade(grades, areas)) {
    return [];
  }
  return areas.filter((area) => {
    const avg = calcularPromedioMateria(grades[area.id]);
    return avg < PASSING_GRADE;
  });
}

export function countFailedAreas(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): number {
  return getFailedAreas(grades, areas).length;
}

export function isStudentPromoted(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): boolean {
  if (!hasAnyEnteredGrade(grades, areas)) {
    return false;
  }
  return calcularPromedioGeneral(grades, areas) >= MIN_GENERAL_PROMOTION_AVG;
}

export function getValuationBand(score: number): ValuationBand | null {
  if (score <= 0) {
    return null;
  }
  if (score < PASSING_GRADE) {
    return { code: 'ED', label: 'En Desarrollo', range: '1–50' };
  }
  if (score <= 68) {
    return { code: 'DA', label: 'Desarrollo Aceptable', range: '51–68' };
  }
  if (score <= 84) {
    return { code: 'DO', label: 'Desarrollo Óptimo', range: '69–84' };
  }
  return { code: 'DP', label: 'Desarrollo Pleno', range: '85–100' };
}

export function generarInformePromocion(
  grades: GradesMap,
  areas: CurriculumArea[] = ALL_AREAS
): string {
  if (!hasAnyEnteredGrade(grades, areas)) {
    return '';
  }
  const promedioGeneral = calcularPromedioGeneral(grades, areas);
  const promoted = promedioGeneral >= MIN_GENERAL_PROMOTION_AVG;
  const failedAreas = getFailedAreas(grades, areas);
  const count = failedAreas.length;
  const names = failedAreas.map((a) => a.nombre.toUpperCase()).join(', ');
  const label = count === 1 ? 'MATERIA' : 'MATERIAS';

  if (promoted) {
    if (count === 0) {
      return 'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR.';
    }
    return `EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR: SE ENCUENTRA REPROBADO/A EN ${count} ${label}: ${names}.`;
  }

  if (count === 0) {
    return `EL/LA ESTUDIANTE NO HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR (PROMEDIO GENERAL ANUAL: ${promedioGeneral}).`;
  }

  return `EL/LA ESTUDIANTE NO HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR, REPROBANDO ${count} ${label}: ${names}.`;
}

export function validarLibreta(
  student: StudentInfo,
  grades: GradesMap,
  areas?: CurriculumArea[]
): ValidationError[] {
  const activeAreas = areas ?? getAreasForCourse(student.anioEscolaridad);
  const errors: ValidationError[] = [];

  if (!student.codigoRude.trim()) {
    errors.push({
      field: 'codigoRude',
      message: 'Ingrese el Código RUDE del estudiante.',
    });
  }

  if (!student.apellidosNombres.trim()) {
    errors.push({
      field: 'apellidosNombres',
      message: 'Ingrese los Apellidos y Nombres del estudiante.',
    });
  }

  if (!student.anioEscolaridad.trim()) {
    errors.push({
      field: 'anioEscolaridad',
      message: 'Seleccione o ingrese el Año de Escolaridad.',
    });
  }

  for (const area of activeAreas) {
    const g = grades[area.id];
    if (!g) continue;
    const values = [g.t1, g.t2, g.t3];
    if (values.some((v) => !Number.isFinite(v) || v < 0 || v > 100)) {
      errors.push({
        field: 'grades',
        message: `Las notas de ${area.nombre} deben estar entre 0 y 100.`,
      });
      break;
    }
  }

  return errors;
}

export function formatShortDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('es-BO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}
