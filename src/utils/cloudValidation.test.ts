import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALLOWED_AREA_IDS,
  FIELD_LIMITS,
  isAdminEmail,
  sanitizeGradesForCloud,
  sanitizeLibretaDataForCloud,
  sanitizeSchoolForCloud,
  toSafeDocId,
  validateCloudEmail,
  validateCloudLibretaId,
} from './cloudValidation.ts';
import { LibretaRecord } from '../types/libreta.ts';

test('toSafeDocId enforces ID regex and max length (ID poisoning guard)', () => {
  assert.equal(validateCloudLibretaId('lib-12345_ok'), true);
  assert.equal(validateCloudLibretaId('../evil$#id'), false);
  const longId = 'a'.repeat(200);
  const safe = toSafeDocId(longId);
  assert.equal(safe.length, FIELD_LIMITS.id);
  assert.equal(validateCloudLibretaId(safe), true);
  assert.equal(validateCloudLibretaId(toSafeDocId('../evil$#id')), true);
});

test('sanitizeGradesForCloud drops unknown injected area keys and clamps grades 0..100', () => {
  const dirty = sanitizeGradesForCloud({
    matematicas: { t1: 150, t2: -10, t3: 85.6 },
    injectedArea: { t1: 100, t2: 100, t3: 100 },
  });
  assert.deepEqual(Object.keys(dirty), ['matematicas']);
  assert.deepEqual(dirty.matematicas, { t1: 100, t2: 0, t3: 86 });
  assert.equal(ALLOWED_AREA_IDS.length, 16);
});

test('sanitizeLibretaDataForCloud clamps strings and enforces blueprint bounds', () => {
  const rec: LibretaRecord = {
    id: 'lib/bad id!',
    school: {
      unidadEducativa: 'X'.repeat(300),
      distritoEducativo: 'santa cruz 2',
      turno: 'mañana',
      departamento: 'santa cruz',
      dependencia: 'privada',
      gestion: '2026',
      nombreMaestro: 'LIC. JHON',
      nombreDirector: 'LIC. JHON HILTON SEJAS BRAVO',
    },
    student: {
      codigoRude: '1'.repeat(80),
      apellidosNombres: 'N'.repeat(300),
      anioEscolaridad: 'PRIMERO DE SECUNDARIA',
    },
    grades: {
      matematicas: { t1: 70, t2: 75, t3: 80 },
      extraHack: { t1: 99, t2: 99, t3: 99 },
    },
    informePromocion: 'A'.repeat(900),
    informePersonalizado: false,
    promedioGeneral: 140,
    updatedAt: '2026-12-29T00:00:00.000Z',
  };
  const clean = sanitizeLibretaDataForCloud(rec, 'LIC. JHON');
  assert.equal(validateCloudLibretaId(clean.id), true);
  assert.equal(clean.school.unidadEducativa.length, FIELD_LIMITS.unidadEducativa);
  assert.equal(clean.student.codigoRude.length, FIELD_LIMITS.codigoRude);
  assert.equal(clean.student.apellidosNombres.length, FIELD_LIMITS.apellidosNombres);
  assert.equal(clean.informePromocion.length, FIELD_LIMITS.informePromocion);
  assert.equal(clean.promedioGeneral, 100);
  assert.deepEqual(Object.keys(clean.grades), ['matematicas']);
});

test('sanitizeSchoolForCloud ensures 4-digit gestion', () => {
  const clean = sanitizeSchoolForCloud({
    unidadEducativa: '30711139 - UE RANDOM',
    distritoEducativo: 'SCZ 2',
    turno: 'MAÑANA',
    departamento: 'SANTA CRUZ',
    dependencia: 'PRIVADA',
    gestion: 'bad!',
    nombreMaestro: '',
    nombreDirector: 'LIC. JHON HILTON SEJAS BRAVO',
  });
  assert.match(clean.gestion, /^[0-9]{4}$/);
});

test('email and admin helpers validate correctly', () => {
  assert.equal(validateCloudEmail('docente@gmail.com'), true);
  assert.equal(validateCloudEmail('not-an-email'), false);
  assert.equal(isAdminEmail('SEC.JHON26@GMAIL.COM'), true);
  assert.equal(isAdminEmail('otro@gmail.com'), false);
});
