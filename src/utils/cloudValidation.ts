import {
  GradesMap,
  LibretaRecord,
  SchoolInfo,
  StudentInfo,
  TrimesterGrades,
} from '../types/libreta';

export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const GESTION_REGEX = /^[0-9]{4}$/;

export const ALLOWED_AREA_IDS = [
  'comunicacion-lenguajes',
  'lengua-extranjera',
  'ciencias-sociales',
  'ciencias-sociales-geografia',
  'ciencias-sociales-historia',
  'educacion-fisica',
  'educacion-musical',
  'artes-plasticas',
  'matematicas',
  'tecnica-tecnologica-general',
  'tecnica-tecnologica',
  'biologia',
  'fisica',
  'quimica',
  'cosmovisiones-filosofia',
  'valores-religiones',
] as const;

const ALLOWED_AREA_SET = new Set<string>(ALLOWED_AREA_IDS);

export const FIELD_LIMITS = {
  schoolId: 64,
  id: 128,
  unidadEducativa: 160,
  distritoEducativo: 120,
  turno: 80,
  departamento: 60,
  dependencia: 60,
  gestion: 4,
  nombreDirector: 160,
  nombreMaestro: 160,
  codigoRude: 40,
  apellidosNombres: 160,
  anioEscolaridad: 80,
  informePromocion: 600,
  email: 254,
  fullName: 160,
  creadoPor: 160,
  actualizadoPor: 160,
} as const;

export const ADMIN_EMAIL_LOWER = 'sec.jhon26@gmail.com';

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL_LOWER;
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function toSafeDocId(raw: string, prefix = 'lib'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  const base = cleaned || `${prefix}-${Date.now()}`;
  return base.slice(0, FIELD_LIMITS.id);
}

function clampGradeNumber(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function sanitizeSchoolForCloud(school: SchoolInfo): SchoolInfo {
  const rawGestion = school.gestion.replace(/[^0-9]/g, '').slice(0, 4);
  return {
    unidadEducativa:
      clampString(school.unidadEducativa.toUpperCase(), FIELD_LIMITS.unidadEducativa) ||
      'UNIDAD EDUCATIVA',
    distritoEducativo:
      clampString(school.distritoEducativo.toUpperCase(), FIELD_LIMITS.distritoEducativo) ||
      'DISTRITO',
    turno: clampString(school.turno.toUpperCase(), FIELD_LIMITS.turno) || 'MAÑANA',
    departamento:
      clampString(school.departamento.toUpperCase(), FIELD_LIMITS.departamento) ||
      'SANTA CRUZ',
    dependencia:
      clampString(school.dependencia.toUpperCase(), FIELD_LIMITS.dependencia) ||
      'PRIVADA',
    gestion: GESTION_REGEX.test(rawGestion) ? rawGestion : String(new Date().getFullYear()),
    nombreMaestro: clampString(
      school.nombreMaestro.toUpperCase(),
      FIELD_LIMITS.nombreMaestro
    ),
    nombreDirector: clampString(
      school.nombreDirector.toUpperCase(),
      FIELD_LIMITS.nombreDirector
    ),
  };
}

export function sanitizeStudentForCloud(student: StudentInfo): StudentInfo {
  return {
    codigoRude:
      clampString(student.codigoRude.toUpperCase(), FIELD_LIMITS.codigoRude) || 'S/R',
    apellidosNombres:
      clampString(
        student.apellidosNombres.toUpperCase(),
        FIELD_LIMITS.apellidosNombres
      ) || 'SIN NOMBRE',
    anioEscolaridad:
      clampString(student.anioEscolaridad, FIELD_LIMITS.anioEscolaridad) ||
      'PRIMERO DE SECUNDARIA',
  };
}

export function sanitizeGradesForCloud(grades: GradesMap): GradesMap {
  const sanitized: GradesMap = {};
  for (const [areaId, tri] of Object.entries(grades)) {
    if (!ALLOWED_AREA_SET.has(areaId)) continue;
    const t: Partial<TrimesterGrades> = tri ?? {};
    sanitized[areaId] = {
      t1: clampGradeNumber(t.t1),
      t2: clampGradeNumber(t.t2),
      t3: clampGradeNumber(t.t3),
    };
  }
  return sanitized;
}

export function sanitizeLibretaDataForCloud(
  record: LibretaRecord,
  actorName: string
): {
  id: string;
  school: SchoolInfo;
  student: StudentInfo;
  grades: GradesMap;
  informePromocion: string;
  informePersonalizado: boolean;
  promedioGeneral: number;
  creadoPor: string;
  actualizadoPor: string;
} {
  const safeActor =
    clampString(actorName.toUpperCase(), FIELD_LIMITS.actualizadoPor) || 'DOCENTE';
  const safeCreator =
    clampString(
      (record.creadoPor || actorName).toUpperCase(),
      FIELD_LIMITS.creadoPor
    ) || safeActor;
  const safeAvg = clampGradeNumber(record.promedioGeneral);

  return {
    id: toSafeDocId(record.id, 'lib'),
    school: sanitizeSchoolForCloud(record.school),
    student: sanitizeStudentForCloud(record.student),
    grades: sanitizeGradesForCloud(record.grades),
    informePromocion: clampString(
      record.informePromocion,
      FIELD_LIMITS.informePromocion
    ),
    informePersonalizado: Boolean(record.informePersonalizado),
    promedioGeneral: safeAvg,
    creadoPor: safeCreator,
    actualizadoPor: safeActor,
  };
}

export function validateCloudLibretaId(id: string): boolean {
  return id.length >= 1 && id.length <= FIELD_LIMITS.id && SAFE_ID_REGEX.test(id);
}

export function validateCloudEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return (
    normalized.length >= 3 &&
    normalized.length <= FIELD_LIMITS.email &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
  );
}
