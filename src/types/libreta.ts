export interface SchoolInfo {
  unidadEducativa: string;
  distritoEducativo: string;
  turno: string;
  departamento: string;
  dependencia: string;
  gestion: string;
  nombreMaestro: string;
  nombreDirector: string;
}

export interface StudentInfo {
  codigoRude: string;
  apellidosNombres: string;
  anioEscolaridad: string;
}

export interface CurriculumArea {
  id: string;
  nombre: string;
  campoId: string;
}

export interface CurriculumField {
  id: string;
  nombre: string;
  areas: CurriculumArea[];
}

export type CurriculumLevelId = '1-2' | '3-4' | '5-6';

export interface CurriculumTemplate {
  id: CurriculumLevelId;
  label: string;
  fields: CurriculumField[];
}

export interface TrimesterGrades {
  t1: number;
  t2: number;
  t3: number;
}

export type GradesMap = Record<string, TrimesterGrades>;

export interface LibretaRecord {
  id: string;
  school: SchoolInfo;
  student: StudentInfo;
  grades: GradesMap;
  informePromocion: string;
  informePersonalizado: boolean;
  promedioGeneral: number;
  updatedAt: string;
  creadoPor?: string;
  actualizadoPor?: string;
}

export interface ValidationError {
  field: 'codigoRude' | 'apellidosNombres' | 'anioEscolaridad' | 'grades';
  message: string;
}

export interface ValuationBand {
  code: 'ED' | 'DA' | 'DO' | 'DP';
  label: string;
  range: string;
}

export type GradoName =
  | 'PRIMERO'
  | 'SEGUNDO'
  | 'TERCERO'
  | 'CUARTO'
  | 'QUINTO'
  | 'SEXTO';

export interface TeacherAccount {
  id: string;
  username: string;
  fullName: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface TeacherSession {
  id: string;
  username: string;
  fullName: string;
}

