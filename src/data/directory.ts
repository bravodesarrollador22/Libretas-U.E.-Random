import { DEFAULT_SCHOOL_INFO } from './curriculum';
import { SchoolInfo, TeacherAccount } from '../types/libreta';

/**
 * Unidades Educativas autorizadas del sistema.
 * Para añadir otra Unidad Educativa, agregue una nueva entrada a esta lista.
 */
export const DIRECTORY_SCHOOLS: SchoolInfo[] = [
  { ...DEFAULT_SCHOOL_INFO },
];

/**
 * Cuentas de maestras y maestros autorizados (sin contraseñas en texto plano).
 * Cada cuenta almacena únicamente su sal aleatoria (hex) y hash PBKDF2-SHA256.
 */
export const DIRECTORY_TEACHERS: TeacherAccount[] = [
  {
    id: 'doc-profjhon',
    username: 'profjhon',
    fullName: 'LIC. JHON HILTON SEJAS BRAVO',
    salt: '90aa4b41c71892c48c3cd83b24bc2744',
    passwordHash: 'dba87edae0da9499d4af00efbe48601f8a12257fc22c8195724d0dd55e29f605',
    createdAt: '2026-12-28T00:00:00.000Z',
  },
  {
    id: 'doc-profguilmer',
    username: 'profguilmer',
    fullName: 'LIC. GUILMER VALENCIA MONTES',
    salt: '1c14df247699c7c285252284f2bc0646',
    passwordHash: 'f3fb9396f1b1d5cc82d14d5765fefd7484d06a8b7fc894d3dcc5fbaf59de62a7',
    createdAt: '2026-12-28T00:00:00.000Z',
  },
];
