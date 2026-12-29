import {
  CurriculumArea,
  CurriculumField,
  CurriculumLevelId,
  CurriculumTemplate,
  LibretaRecord,
  SchoolInfo,
} from '../types/libreta';

export const SCHOOL_LOGO_URL = '/assets/aistudio/logo_UE._RAMDOM__c4cf214c.png';

export const DEFAULT_SCHOOL_INFO: SchoolInfo = {
  unidadEducativa: '30711139 - UNIDAD EDUCATIVA RANDOM',
  distritoEducativo: 'SANTA CRUZ 2',
  turno: 'MAÑANA , TARDE',
  departamento: 'SANTA CRUZ',
  dependencia: 'PRIVADA',
  gestion: '2026',
  nombreMaestro: '',
  nombreDirector: 'LIC. JHON HILTON SEJAS BRAVO',
};

export const GRADOS = [
  'PRIMERO',
  'SEGUNDO',
  'TERCERO',
  'CUARTO',
  'QUINTO',
  'SEXTO',
] as const;

export const PARALELOS = ['A', 'B', 'C'] as const;

export const GESTION_OPTIONS: string[] = ['2024', '2025', '2026', '2027', '2028'];

export interface CourseCatalogItem {
  grado: (typeof GRADOS)[number];
  shortLabel: string;
  fullLabel: string;
  levelId: CurriculumLevelId;
  levelLabel: string;
  areaCount: number;
}

export const COURSE_CATALOG: CourseCatalogItem[] = [
  {
    grado: 'PRIMERO',
    shortLabel: '1ro de Secundaria',
    fullLabel: 'PRIMERO DE SECUNDARIA',
    levelId: '1-2',
    levelLabel: 'Plan 1ro y 2do',
    areaCount: 11,
  },
  {
    grado: 'SEGUNDO',
    shortLabel: '2do de Secundaria',
    fullLabel: 'SEGUNDO DE SECUNDARIA',
    levelId: '1-2',
    levelLabel: 'Plan 1ro y 2do',
    areaCount: 11,
  },
  {
    grado: 'TERCERO',
    shortLabel: '3ro de Secundaria',
    fullLabel: 'TERCERO DE SECUNDARIA',
    levelId: '3-4',
    levelLabel: 'Plan 3ro y 4to',
    areaCount: 13,
  },
  {
    grado: 'CUARTO',
    shortLabel: '4to de Secundaria',
    fullLabel: 'CUARTO DE SECUNDARIA',
    levelId: '3-4',
    levelLabel: 'Plan 3ro y 4to',
    areaCount: 13,
  },
  {
    grado: 'QUINTO',
    shortLabel: '5to de Secundaria',
    fullLabel: 'QUINTO DE SECUNDARIA',
    levelId: '5-6',
    levelLabel: 'Plan 5to y 6to',
    areaCount: 13,
  },
  {
    grado: 'SEXTO',
    shortLabel: '6to de Secundaria',
    fullLabel: 'SEXTO DE SECUNDARIA',
    levelId: '5-6',
    levelLabel: 'Plan 5to y 6to',
    areaCount: 13,
  },
];

export const GRADO_OPTIONS: string[] = GRADOS.map(
  (grado) => `${grado} DE SECUNDARIA`
);

export function getCourseOptionsForGrade(
  grado?: (typeof GRADOS)[number] | null
): string[] {
  if (!grado) return GRADO_OPTIONS;
  return [`${grado} DE SECUNDARIA`];
}

export function extractGradeFromCourse(
  anioEscolaridad: string
): (typeof GRADOS)[number] | null {
  const normalized = anioEscolaridad.trim().toUpperCase();
  for (const grado of GRADOS) {
    if (normalized.startsWith(grado)) {
      return grado;
    }
  }
  return null;
}

export const DEPARTAMENTO_OPTIONS = [
  'BENI',
  'CHUQUISACA',
  'COCHABAMBA',
  'LA PAZ',
  'ORURO',
  'PANDO',
  'POTOSÍ',
  'SANTA CRUZ',
  'TARIJA',
];

export const DEPENDENCIA_OPTIONS = ['FISCAL', 'DE CONVENIO', 'PRIVADA'];

// Plan 1ro y 2do de Secundaria (11 áreas curriculares)
export const CURRICULUM_1_2: CurriculumField[] = [
  {
    id: 'comunidad-sociedad',
    nombre: 'COMUNIDAD Y SOCIEDAD',
    areas: [
      { id: 'comunicacion-lenguajes', nombre: 'COMUNICACIÓN Y LENGUAJES', campoId: 'comunidad-sociedad' },
      { id: 'lengua-extranjera', nombre: 'LENGUA EXTRANJERA', campoId: 'comunidad-sociedad' },
      { id: 'ciencias-sociales', nombre: 'CIENCIAS SOCIALES', campoId: 'comunidad-sociedad' },
      { id: 'educacion-fisica', nombre: 'EDUCACIÓN FÍSICA Y DEPORTES', campoId: 'comunidad-sociedad' },
      { id: 'educacion-musical', nombre: 'EDUCACIÓN MUSICAL', campoId: 'comunidad-sociedad' },
      { id: 'artes-plasticas', nombre: 'ARTES PLÁSTICAS Y VISUALES', campoId: 'comunidad-sociedad' },
    ],
  },
  {
    id: 'ciencia-tecnologia-produccion',
    nombre: 'CIENCIA TECNOLOGÍA Y PRODUCCIÓN',
    areas: [
      { id: 'matematicas', nombre: 'MATEMÁTICAS', campoId: 'ciencia-tecnologia-produccion' },
      { id: 'tecnica-tecnologica-general', nombre: 'TÉCNICA TECNOLÓGICA GENERAL', campoId: 'ciencia-tecnologia-produccion' },
    ],
  },
  {
    id: 'vida-tierra-territorio',
    nombre: 'VIDA TIERRA Y TERRITORIO',
    areas: [
      { id: 'biologia', nombre: 'CIENCIAS NATURALES: BIOLOGÍA', campoId: 'vida-tierra-territorio' },
    ],
  },
  {
    id: 'cosmos-pensamiento',
    nombre: 'COSMOS Y PENSAMIENTO',
    areas: [
      { id: 'cosmovisiones-filosofia', nombre: 'COSMOVISIONES Y FILOSOFÍA', campoId: 'cosmos-pensamiento' },
      { id: 'valores-religiones', nombre: 'VALORES Y RELIGIONES', campoId: 'cosmos-pensamiento' },
    ],
  },
];

// Plan 3ro y 4to de Secundaria (13 áreas curriculares)
export const CURRICULUM_3_4: CurriculumField[] = [
  {
    id: 'comunidad-sociedad',
    nombre: 'COMUNIDAD Y SOCIEDAD',
    areas: [
      { id: 'comunicacion-lenguajes', nombre: 'COMUNICACIÓN Y LENGUAJES', campoId: 'comunidad-sociedad' },
      { id: 'lengua-extranjera', nombre: 'LENGUA EXTRANJERA', campoId: 'comunidad-sociedad' },
      { id: 'ciencias-sociales', nombre: 'CIENCIAS SOCIALES', campoId: 'comunidad-sociedad' },
      { id: 'educacion-fisica', nombre: 'EDUCACIÓN FÍSICA Y DEPORTES', campoId: 'comunidad-sociedad' },
      { id: 'educacion-musical', nombre: 'EDUCACIÓN MUSICAL', campoId: 'comunidad-sociedad' },
      { id: 'artes-plasticas', nombre: 'ARTES PLÁSTICAS Y VISUALES', campoId: 'comunidad-sociedad' },
    ],
  },
  {
    id: 'ciencia-tecnologia-produccion',
    nombre: 'CIENCIA TECNOLOGÍA Y PRODUCCIÓN',
    areas: [
      { id: 'matematicas', nombre: 'MATEMÁTICAS', campoId: 'ciencia-tecnologia-produccion' },
      { id: 'tecnica-tecnologica', nombre: 'TÉCNICA TECNOLÓGICA', campoId: 'ciencia-tecnologia-produccion' },
    ],
  },
  {
    id: 'vida-tierra-territorio',
    nombre: 'VIDA TIERRA Y TERRITORIO',
    areas: [
      { id: 'biologia', nombre: 'CIENCIAS NATURALES: BIOLOGÍA', campoId: 'vida-tierra-territorio' },
      { id: 'fisica', nombre: 'CIENCIAS NATURALES: FÍSICA', campoId: 'vida-tierra-territorio' },
      { id: 'quimica', nombre: 'CIENCIAS NATURALES: QUÍMICA', campoId: 'vida-tierra-territorio' },
    ],
  },
  {
    id: 'cosmos-pensamiento',
    nombre: 'COSMOS Y PENSAMIENTO',
    areas: [
      { id: 'cosmovisiones-filosofia', nombre: 'COSMOVISIONES Y FILOSOFÍA', campoId: 'cosmos-pensamiento' },
      { id: 'valores-religiones', nombre: 'VALORES Y RELIGIONES', campoId: 'cosmos-pensamiento' },
    ],
  },
];

// Plan 5to y 6to de Secundaria (13 áreas curriculares)
export const CURRICULUM_5_6: CurriculumField[] = [
  {
    id: 'comunidad-sociedad',
    nombre: 'COMUNIDAD Y SOCIEDAD',
    areas: [
      { id: 'comunicacion-lenguajes', nombre: 'COMUNICACIÓN Y LENGUAJES', campoId: 'comunidad-sociedad' },
      { id: 'lengua-extranjera', nombre: 'LENGUA EXTRANJERA', campoId: 'comunidad-sociedad' },
      { id: 'ciencias-sociales-geografia', nombre: 'CIENCIAS SOCIALES: GEOGRAFÍA', campoId: 'comunidad-sociedad' },
      { id: 'ciencias-sociales-historia', nombre: 'CIENCIAS SOCIALES: HISTORIA', campoId: 'comunidad-sociedad' },
      { id: 'educacion-fisica', nombre: 'EDUCACIÓN FÍSICA Y DEPORTES', campoId: 'comunidad-sociedad' },
      { id: 'educacion-musical', nombre: 'EDUCACIÓN MUSICAL', campoId: 'comunidad-sociedad' },
      { id: 'artes-plasticas', nombre: 'ARTES PLÁSTICAS Y VISUALES', campoId: 'comunidad-sociedad' },
    ],
  },
  {
    id: 'ciencia-tecnologia-produccion',
    nombre: 'CIENCIA TECNOLOGÍA Y PRODUCCIÓN',
    areas: [
      { id: 'matematicas', nombre: 'MATEMÁTICAS', campoId: 'ciencia-tecnologia-produccion' },
    ],
  },
  {
    id: 'vida-tierra-territorio',
    nombre: 'VIDA TIERRA Y TERRITORIO',
    areas: [
      { id: 'biologia', nombre: 'CIENCIAS NATURALES: BIOLOGÍA', campoId: 'vida-tierra-territorio' },
      { id: 'fisica', nombre: 'CIENCIAS NATURALES: FÍSICA', campoId: 'vida-tierra-territorio' },
      { id: 'quimica', nombre: 'CIENCIAS NATURALES: QUÍMICA', campoId: 'vida-tierra-territorio' },
    ],
  },
  {
    id: 'cosmos-pensamiento',
    nombre: 'COSMOS Y PENSAMIENTO',
    areas: [
      { id: 'cosmovisiones-filosofia', nombre: 'COSMOVISIONES Y FILOSOFÍA', campoId: 'cosmos-pensamiento' },
      { id: 'valores-religiones', nombre: 'VALORES Y RELIGIONES', campoId: 'cosmos-pensamiento' },
    ],
  },
];

export const CURRICULUM_TEMPLATES: Record<CurriculumLevelId, CurriculumTemplate> = {
  '1-2': {
    id: '1-2',
    label: '1ro y 2do de Secundaria',
    fields: CURRICULUM_1_2,
  },
  '3-4': {
    id: '3-4',
    label: '3ro y 4to de Secundaria',
    fields: CURRICULUM_3_4,
  },
  '5-6': {
    id: '5-6',
    label: '5to y 6to de Secundaria',
    fields: CURRICULUM_5_6,
  },
};

export function getCurriculumLevelForCourse(anioEscolaridad: string): CurriculumLevelId {
  const normalized = anioEscolaridad.toUpperCase();
  if (normalized.startsWith('PRIMERO') || normalized.startsWith('SEGUNDO')) {
    return '1-2';
  }
  if (normalized.startsWith('TERCERO') || normalized.startsWith('CUARTO')) {
    return '3-4';
  }
  return '5-6';
}

export function getCurriculumForCourse(anioEscolaridad: string): CurriculumTemplate {
  return CURRICULUM_TEMPLATES[getCurriculumLevelForCourse(anioEscolaridad)];
}

export function getAreasForCourse(anioEscolaridad: string): CurriculumArea[] {
  return getCurriculumForCourse(anioEscolaridad).fields.flatMap((field) => field.areas);
}

// Default alias retained for compatibility (5to y 6to de Secundaria)
export const CURRICULUM_FIELDS: CurriculumField[] = CURRICULUM_5_6;
export const ALL_AREAS: CurriculumArea[] = CURRICULUM_5_6.flatMap((field) => field.areas);

const UNIQUE_AREA_MAP = new Map<string, CurriculumArea>();
for (const tpl of Object.values(CURRICULUM_TEMPLATES)) {
  for (const field of tpl.fields) {
    for (const area of field.areas) {
      UNIQUE_AREA_MAP.set(area.id, area);
    }
  }
}
export const ALL_UNIQUE_AREAS: CurriculumArea[] = Array.from(UNIQUE_AREA_MAP.values());

export const SEED_LIBRETAS: LibretaRecord[] = [
  {
    id: 'seed-1-2',
    school: { ...DEFAULT_SCHOOL_INFO },
    student: {
      codigoRude: '819800452021123',
      apellidosNombres: 'CHOQUE MAMANI SOFÍA VALENTINA',
      anioEscolaridad: 'PRIMERO DE SECUNDARIA',
    },
    grades: {
      'comunicacion-lenguajes': { t1: 88, t2: 90, t3: 92 },
      'lengua-extranjera': { t1: 82, t2: 85, t3: 88 },
      'ciencias-sociales': { t1: 86, t2: 88, t3: 90 },
      'educacion-fisica': { t1: 92, t2: 94, t3: 95 },
      'educacion-musical': { t1: 87, t2: 89, t3: 91 },
      'artes-plasticas': { t1: 85, t2: 88, t3: 90 },
      matematicas: { t1: 80, t2: 83, t3: 86 },
      'tecnica-tecnologica-general': { t1: 89, t2: 91, t3: 93 },
      biologia: { t1: 84, t2: 86, t3: 89 },
      'cosmovisiones-filosofia': { t1: 88, t2: 90, t3: 92 },
      'valores-religiones': { t1: 90, t2: 92, t3: 94 },
    },
    informePromocion: 'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR.',
    informePersonalizado: false,
    promedioGeneral: 89,
    updatedAt: '2026-11-29T10:15:00.000Z',
  },
  {
    id: 'seed-1',
    school: { ...DEFAULT_SCHOOL_INFO },
    student: {
      codigoRude: '819800452021456',
      apellidosNombres: 'MENDOZA VARGAS CAMILA SOFÍA',
      anioEscolaridad: 'CUARTO DE SECUNDARIA',
    },
    grades: {
      'comunicacion-lenguajes': { t1: 86, t2: 89, t3: 92 },
      'lengua-extranjera': { t1: 80, t2: 84, t3: 88 },
      'ciencias-sociales': { t1: 83, t2: 86, t3: 89 },
      'educacion-fisica': { t1: 91, t2: 92, t3: 94 },
      'educacion-musical': { t1: 88, t2: 90, t3: 91 },
      'artes-plasticas': { t1: 85, t2: 87, t3: 90 },
      matematicas: { t1: 78, t2: 83, t3: 86 },
      'tecnica-tecnologica': { t1: 84, t2: 88, t3: 90 },
      biologia: { t1: 82, t2: 85, t3: 89 },
      fisica: { t1: 76, t2: 80, t3: 84 },
      quimica: { t1: 79, t2: 82, t3: 85 },
      'cosmovisiones-filosofia': { t1: 88, t2: 90, t3: 92 },
      'valores-religiones': { t1: 90, t2: 92, t3: 95 },
    },
    informePromocion: 'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR.',
    informePersonalizado: false,
    promedioGeneral: 87,
    updatedAt: '2026-11-28T15:30:00.000Z',
  },
  {
    id: 'seed-2',
    school: { ...DEFAULT_SCHOOL_INFO },
    student: {
      codigoRude: '819800452021789',
      apellidosNombres: 'QUISPE FLORES MATEO ALEJANDRO',
      anioEscolaridad: 'TERCERO DE SECUNDARIA',
    },
    grades: {
      'comunicacion-lenguajes': { t1: 72, t2: 75, t3: 78 },
      'lengua-extranjera': { t1: 68, t2: 70, t3: 74 },
      'ciencias-sociales': { t1: 72, t2: 74, t3: 78 },
      'educacion-fisica': { t1: 88, t2: 90, t3: 92 },
      'educacion-musical': { t1: 80, t2: 82, t3: 85 },
      'artes-plasticas': { t1: 76, t2: 78, t3: 80 },
      matematicas: { t1: 48, t2: 50, t3: 51 },
      'tecnica-tecnologica': { t1: 70, t2: 73, t3: 76 },
      biologia: { t1: 65, t2: 68, t3: 71 },
      fisica: { t1: 42, t2: 46, t3: 49 },
      quimica: { t1: 58, t2: 62, t3: 65 },
      'cosmovisiones-filosofia': { t1: 75, t2: 77, t3: 80 },
      'valores-religiones': { t1: 82, t2: 84, t3: 86 },
    },
    informePromocion: 'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR: SE ENCUENTRA REPROBADO/A EN 2 MATERIAS: MATEMÁTICAS, CIENCIAS NATURALES: FÍSICA.',
    informePersonalizado: false,
    promedioGeneral: 72,
    updatedAt: '2026-11-27T18:10:00.000Z',
  },
];
