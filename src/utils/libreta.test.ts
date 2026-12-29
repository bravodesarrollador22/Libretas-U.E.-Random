import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COURSE_CATALOG,
  DEFAULT_SCHOOL_INFO,
  extractGradeFromCourse,
  getAreasForCourse,
  getCourseOptionsForGrade,
  getCurriculumLevelForCourse,
  GRADO_OPTIONS,
  SEED_LIBRETAS,
} from '../data/curriculum';
import { DIRECTORY_TEACHERS } from '../data/directory';
import {
  generateSaltHex,
  hashPassword,
  normalizeUsername,
  validateLoginInput,
  verifyPassword,
} from './auth';
import { parseImportedLibretas } from './storage';
import {
  calcularPromedioGeneral,
  calcularPromedioMateria,
  createEmptyGrades,
  generarInformePromocion,
  getValuationBand,
  isStudentPromoted,
  numeroALetras,
  parseClipboardGrades,
  sanitizeGradeInput,
  validarLibreta,
} from './libreta';

test('GRADO_OPTIONS contains 6 secondary courses without parallels', () => {
  assert.equal(GRADO_OPTIONS.length, 6);
  assert.deepEqual(GRADO_OPTIONS, [
    'PRIMERO DE SECUNDARIA',
    'SEGUNDO DE SECUNDARIA',
    'TERCERO DE SECUNDARIA',
    'CUARTO DE SECUNDARIA',
    'QUINTO DE SECUNDARIA',
    'SEXTO DE SECUNDARIA',
  ]);
});

test('getCurriculumLevelForCourse maps courses to the 3 official templates', () => {
  assert.equal(getCurriculumLevelForCourse('PRIMERO DE SECUNDARIA "A"'), '1-2');
  assert.equal(getCurriculumLevelForCourse('SEGUNDO DE SECUNDARIA "C"'), '1-2');
  assert.equal(getCurriculumLevelForCourse('TERCERO DE SECUNDARIA "B"'), '3-4');
  assert.equal(getCurriculumLevelForCourse('CUARTO DE SECUNDARIA "A"'), '3-4');
  assert.equal(getCurriculumLevelForCourse('QUINTO DE SECUNDARIA "C"'), '5-6');
  assert.equal(getCurriculumLevelForCourse('SEXTO DE SECUNDARIA "A"'), '5-6');

  const areas12 = getAreasForCourse('PRIMERO DE SECUNDARIA "A"');
  assert.equal(areas12.length, 11);
  assert.ok(areas12.some((a) => a.nombre === 'TÉCNICA TECNOLÓGICA GENERAL'));
  assert.ok(areas12.some((a) => a.nombre === 'CIENCIAS SOCIALES'));
  assert.ok(!areas12.some((a) => a.id === 'fisica'));

  const areas34 = getAreasForCourse('TERCERO DE SECUNDARIA "B"');
  assert.equal(areas34.length, 13);
  assert.ok(areas34.some((a) => a.nombre === 'TÉCNICA TECNOLÓGICA'));
  assert.ok(areas34.some((a) => a.nombre === 'CIENCIAS SOCIALES'));
  assert.ok(areas34.some((a) => a.id === 'fisica'));
  assert.ok(areas34.some((a) => a.id === 'quimica'));

  const areas56 = getAreasForCourse('SEXTO DE SECUNDARIA "A"');
  assert.equal(areas56.length, 13);
  assert.ok(areas56.some((a) => a.nombre === 'CIENCIAS SOCIALES: GEOGRAFÍA'));
  assert.ok(areas56.some((a) => a.nombre === 'CIENCIAS SOCIALES: HISTORIA'));
  assert.ok(!areas56.some((a) => a.id === 'tecnica-tecnologica'));
});

test('numeroALetras converts key integers 0..100 accurately in Spanish', () => {
  assert.equal(numeroALetras(0), 'CERO');
  assert.equal(numeroALetras(1), 'UNO');
  assert.equal(numeroALetras(15), 'QUINCE');
  assert.equal(numeroALetras(16), 'DIECISÉIS');
  assert.equal(numeroALetras(20), 'VEINTE');
  assert.equal(numeroALetras(21), 'VEINTIUNO');
  assert.equal(numeroALetras(29), 'VEINTINUEVE');
  assert.equal(numeroALetras(30), 'TREINTA');
  assert.equal(numeroALetras(31), 'TREINTA Y UNO');
  assert.equal(numeroALetras(51), 'CINCUENTA Y UNO');
  assert.equal(numeroALetras(85), 'OCHENTA Y CINCO');
  assert.equal(numeroALetras(99), 'NOVENTA Y NUEVE');
  assert.equal(numeroALetras(100), 'CIEN');
  assert.equal(numeroALetras(-5), 'CERO');
  assert.equal(numeroALetras(120), 'CIEN');
});

test('calcularPromedioMateria rounds average of 3 trimesters', () => {
  assert.equal(calcularPromedioMateria({ t1: 0, t2: 0, t3: 0 }), 0);
  assert.equal(calcularPromedioMateria({ t1: 80, t2: 85, t3: 90 }), 85);
  assert.equal(calcularPromedioMateria({ t1: 50, t2: 51, t3: 51 }), 51);
  assert.equal(calcularPromedioMateria({ t1: 70, t2: 71, t3: 71 }), 71);
});

test('calcularPromedioGeneral averages all active curriculum areas', () => {
  const areas12 = getAreasForCourse('PRIMERO DE SECUNDARIA "A"');
  const empty = createEmptyGrades(areas12);
  assert.equal(calcularPromedioGeneral(empty, areas12), 0);

  const uniform = createEmptyGrades(areas12);
  for (const area of areas12) {
    uniform[area.id] = { t1: 80, t2: 80, t3: 80 };
  }
  assert.equal(calcularPromedioGeneral(uniform, areas12), 80);

  uniform.matematicas = { t1: 100, t2: 100, t3: 100 };
  assert.equal(calcularPromedioGeneral(uniform, areas12), 82);
});

test('generarInformePromocion promotes when Promedio General Anual >= 61 and lists failed areas', () => {
  const areas34 = getAreasForCourse('TERCERO DE SECUNDARIA "A"');
  const empty = createEmptyGrades(areas34);
  assert.equal(generarInformePromocion(empty, areas34), '');

  // Average 65 with 0 failed -> promoted clean
  const passing = createEmptyGrades(areas34);
  for (const area of areas34) {
    passing[area.id] = { t1: 65, t2: 65, t3: 65 };
  }
  assert.equal(calcularPromedioGeneral(passing, areas34), 65);
  assert.equal(isStudentPromoted(passing, areas34), true);
  assert.equal(
    generarInformePromocion(passing, areas34),
    'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR.'
  );

  // Average >= 61 even with 1 failed subject -> promoted listing subject
  const promotedWithFail = { ...passing, fisica: { t1: 40, t2: 45, t3: 48 } };
  assert.ok(calcularPromedioGeneral(promotedWithFail, areas34) >= 61);
  assert.equal(isStudentPromoted(promotedWithFail, areas34), true);
  assert.equal(
    generarInformePromocion(promotedWithFail, areas34),
    'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR: SE ENCUENTRA REPROBADO/A EN 1 MATERIA: CIENCIAS NATURALES: FÍSICA.'
  );

  // Exact boundary: Average 61 with 0 failed -> PROMOTED
  const avg61 = createEmptyGrades(areas34);
  for (const area of areas34) {
    avg61[area.id] = { t1: 61, t2: 61, t3: 61 };
  }
  assert.equal(calcularPromedioGeneral(avg61, areas34), 61);
  assert.equal(isStudentPromoted(avg61, areas34), true);
  assert.equal(
    generarInformePromocion(avg61, areas34),
    'EL/LA ESTUDIANTE HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR.'
  );

  // Exact boundary: Average 60 with 0 failed -> NOT promoted
  const avg60 = createEmptyGrades(areas34);
  for (const area of areas34) {
    avg60[area.id] = { t1: 60, t2: 60, t3: 60 };
  }
  assert.equal(calcularPromedioGeneral(avg60, areas34), 60);
  assert.equal(isStudentPromoted(avg60, areas34), false);
  assert.equal(
    generarInformePromocion(avg60, areas34),
    'EL/LA ESTUDIANTE NO HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR (PROMEDIO GENERAL ANUAL: 60).'
  );

  // Average < 61 with 2 failed subjects -> NOT promoted listing failed subjects
  const failedLowAvg = createEmptyGrades(areas34);
  for (const area of areas34) {
    failedLowAvg[area.id] = { t1: 58, t2: 58, t3: 58 };
  }
  failedLowAvg.matematicas = { t1: 40, t2: 40, t3: 40 };
  failedLowAvg.fisica = { t1: 40, t2: 40, t3: 40 };
  assert.ok(calcularPromedioGeneral(failedLowAvg, areas34) < 61);
  assert.equal(isStudentPromoted(failedLowAvg, areas34), false);
  assert.equal(
    generarInformePromocion(failedLowAvg, areas34),
    'EL/LA ESTUDIANTE NO HA SIDO PROMOVIDO/A AL AÑO DE ESCOLARIDAD INMEDIATO SUPERIOR, REPROBANDO 2 MATERIAS: MATEMÁTICAS, CIENCIAS NATURALES: FÍSICA.'
  );
});

test('parseClipboardGrades handles Excel TSV, semicolon, comma, newline, and clamping', () => {
  assert.deepEqual(parseClipboardGrades('80\t85\t90\n70\t75\t80\n'), [
    [80, 85, 90],
    [70, 75, 80],
  ]);
  assert.deepEqual(parseClipboardGrades('85\r\n90\r\n120\r\n-5\r\n'), [
    [85],
    [90],
    [100],
    [0],
  ]);
  assert.deepEqual(parseClipboardGrades('60;70;80'), [[60, 70, 80]]);
  assert.deepEqual(parseClipboardGrades('60, 70, 80'), [[60, 70, 80]]);
  assert.deepEqual(parseClipboardGrades('75,4\t80,6'), [[75, 81]]);
  assert.deepEqual(parseClipboardGrades('   \n  '), []);
});

test('sanitizeGradeInput clamps and parses safely', () => {
  assert.equal(sanitizeGradeInput(''), 0);
  assert.equal(sanitizeGradeInput('abc'), 0);
  assert.equal(sanitizeGradeInput('-10'), 0);
  assert.equal(sanitizeGradeInput('150'), 100);
  assert.equal(sanitizeGradeInput('84.6'), 85);
});

test('getValuationBand returns official Bolivian bands', () => {
  assert.equal(getValuationBand(0), null);
  assert.equal(getValuationBand(45)?.code, 'ED');
  assert.equal(getValuationBand(51)?.code, 'DA');
  assert.equal(getValuationBand(75)?.code, 'DO');
  assert.equal(getValuationBand(92)?.code, 'DP');
});

test('validarLibreta enforces required student fields and valid ranges', () => {
  const areas = getAreasForCourse('SEXTO DE SECUNDARIA "A"');
  const grades = createEmptyGrades(areas);
  const missing = validarLibreta(
    { codigoRude: '', apellidosNombres: '', anioEscolaridad: '' },
    grades,
    areas
  );
  assert.equal(missing.length, 3);

  const valid = validarLibreta(
    {
      codigoRude: '819800452021456',
      apellidosNombres: 'PÉREZ GÓMEZ ANA',
      anioEscolaridad: 'SEXTO DE SECUNDARIA "A"',
    },
    grades,
    areas
  );
  assert.equal(valid.length, 0);

  const badGrade = { ...grades, matematicas: { t1: 120, t2: 50, t3: 60 } };
  const rangeErrors = validarLibreta(
    {
      codigoRude: '819800452021456',
      apellidosNombres: 'PÉREZ GÓMEZ ANA',
      anioEscolaridad: 'SEXTO DE SECUNDARIA "A"',
    },
    badGrade,
    areas
  );
  assert.equal(rangeErrors.length, 1);
  assert.equal(rangeErrors[0].field, 'grades');
});

test('SEED_LIBRETAS stored averages match calculated averages for their assigned course', () => {
  for (const record of SEED_LIBRETAS) {
    const areas = getAreasForCourse(record.student.anioEscolaridad);
    assert.equal(
      record.promedioGeneral,
      calcularPromedioGeneral(record.grades, areas),
      `Mismatch on ${record.student.apellidosNombres}`
    );
  }
});

test('COURSE_CATALOG lists 1ro to 6to without parallels', () => {
  assert.equal(COURSE_CATALOG.length, 6);
  assert.equal(COURSE_CATALOG[0].shortLabel, '1ro de Secundaria');
  assert.equal(COURSE_CATALOG[5].shortLabel, '6to de Secundaria');

  assert.deepEqual(getCourseOptionsForGrade('TERCERO'), [
    'TERCERO DE SECUNDARIA',
  ]);

  assert.equal(extractGradeFromCourse('CUARTO DE SECUNDARIA'), 'CUARTO');
  assert.equal(extractGradeFromCourse(''), null);
});

test('auth helpers validate login and hash/verify passwords with PBKDF2', async () => {
  assert.equal(normalizeUsername('  JPerez '), 'jperez');
  assert.ok(validateLoginInput('', 'clave123') !== null);
  assert.ok(validateLoginInput('jperez', '') !== null);
  assert.equal(validateLoginInput('jperez', 'clave123'), null);

  const salt = generateSaltHex();
  const hash = await hashPassword('claveSegura123', salt);
  assert.notEqual(hash, 'claveSegura123');
  assert.equal(await verifyPassword('claveSegura123', salt, hash), true);
  assert.equal(await verifyPassword('claveIncorrecta', salt, hash), false);
});

test('DEFAULT_SCHOOL_INFO configures the official Director name with Lic. prefix', () => {
  assert.equal(
    DEFAULT_SCHOOL_INFO.nombreDirector,
    'LIC. JHON HILTON SEJAS BRAVO'
  );
});

test('DIRECTORY_TEACHERS contains Profjhon and Profguilmer with valid salted PBKDF2 hashes', () => {
  assert.equal(DIRECTORY_TEACHERS.length, 2);
  const jhon = DIRECTORY_TEACHERS.find((t) => t.username === 'profjhon');
  const guilmer = DIRECTORY_TEACHERS.find((t) => t.username === 'profguilmer');
  assert.ok(jhon);
  assert.ok(guilmer);
  assert.equal(jhon.fullName, 'LIC. JHON HILTON SEJAS BRAVO');
  assert.equal(guilmer.fullName, 'LIC. GUILMER VALENCIA MONTES');
  assert.equal(jhon.salt.length, 32);
  assert.equal(jhon.passwordHash.length, 64);
  assert.equal(guilmer.salt.length, 32);
  assert.equal(guilmer.passwordHash.length, 64);
});

test('parseImportedLibretas skips malformed records and strips legacy parallel suffixes', () => {
  const raw = JSON.stringify([
    null,
    { id: 'bad-no-student' },
    {
      id: 'good-1',
      student: {
        codigoRude: '123456',
        apellidosNombres: 'PÉREZ JUAN',
        anioEscolaridad: 'TERCERO DE SECUNDARIA "B"',
      },
      grades: { matematicas: { t1: 70, t2: 75, t3: 80 } },
    },
  ]);
  const parsed = parseImportedLibretas(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].student.anioEscolaridad, 'TERCERO DE SECUNDARIA');
  assert.equal(
    parsed[0].school.nombreDirector,
    'LIC. JHON HILTON SEJAS BRAVO'
  );
});




