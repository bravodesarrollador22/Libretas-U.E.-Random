import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  FilePlus2,
  FolderOpen,
  Printer,
  Save,
  Settings2,
} from 'lucide-react';
import { EscalaModal } from './components/EscalaModal';
import { GradeUpdateItem, LibretaSheet } from './components/LibretaSheet';
import { LoginScreen } from './components/LoginScreen';
import { SavedLibretasModal } from './components/SavedLibretasModal';
import { SchoolSettingsModal } from './components/SchoolSettingsModal';
import { TeacherPortal } from './components/TeacherPortal';
import { TopBar } from './components/TopBar';
import {
  extractGradeFromCourse,
  getAreasForCourse,
  getCurriculumForCourse,
} from './data/curriculum';
import {
  GradoName,
  GradesMap,
  LibretaRecord,
  SchoolInfo,
  StudentInfo,
  TeacherSession,
  TrimesterGrades,
  ValidationError,
} from './types/libreta';
import {
  calcularPromedioGeneral,
  createEmptyGrades,
  ensureGradesForAreas,
  generarInformePromocion,
  validarLibreta,
} from './utils/libreta';
import {
  exportLibretasJson,
  loadSavedLibretas,
  loadSchoolInfo,
  loadSchoolsList,
  parseImportedLibretas,
  persistLibretas,
  persistSchoolInfo,
  persistSchoolsList,
} from './utils/storage';

type NoticeTone = 'success' | 'error' | 'info';
type AppView = 'portal' | 'sheet';

interface NoticeState {
  tone: NoticeTone;
  text: string;
}

const EMPTY_STUDENT: StudentInfo = {
  codigoRude: '',
  apellidosNombres: '',
  anioEscolaridad: '',
};

function defaultCourseForGrade(grado: GradoName | null): string {
  return grado ? `${grado} DE SECUNDARIA` : '';
}

export default function App() {
  // Active teacher session is intentionally held in React memory only
  const [session, setSession] = useState<TeacherSession | null>(null);
  const [view, setView] = useState<AppView>('portal');
  const [selectedGrade, setSelectedGrade] = useState<GradoName | null>(null);

  const [schools, setSchools] = useState<SchoolInfo[]>(() => loadSchoolsList());
  const [school, setSchool] = useState<SchoolInfo>(() => loadSchoolInfo());
  const [savedRecords, setSavedRecords] = useState<LibretaRecord[]>(() =>
    loadSavedLibretas()
  );
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [student, setStudent] = useState<StudentInfo>({ ...EMPTY_STUDENT });
  const [grades, setGrades] = useState<GradesMap>(() => createEmptyGrades());
  const [informePromocion, setInformePromocion] = useState<string>('');
  const [informePersonalizado, setInformePersonalizado] = useState<boolean>(false);
  const [isDirty, setIsDirty] = useState<boolean>(false);

  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [confirmNewOpen, setConfirmNewOpen] = useState<boolean>(false);

  const [savedModalOpen, setSavedModalOpen] = useState<boolean>(false);
  const [schoolModalOpen, setSchoolModalOpen] = useState<boolean>(false);
  const [scaleModalOpen, setScaleModalOpen] = useState<boolean>(false);

  const showNotice = useCallback((tone: NoticeTone, text: string) => {
    setNotice({ tone, text });
  }, []);

  useEffect(() => {
    if (!notice || notice.tone === 'error') return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const handleAuthenticated = useCallback(
    (nextSession: TeacherSession) => {
      setSession(nextSession);
      setView('portal');
      setSelectedGrade(null);
      setNotice(null);
      setSchool((prev) => {
        const synced = {
          ...prev,
          nombreMaestro: nextSession.fullName,
        };
        persistSchoolInfo(synced);
        return synced;
      });
    },
    []
  );

  const handleLogout = useCallback(() => {
    setSession(null);
    setView('portal');
    setSelectedGrade(null);
    setActiveRecordId(null);
    setStudent({ ...EMPTY_STUDENT });
    setGrades(createEmptyGrades());
    setInformePromocion('');
    setInformePersonalizado(false);
    setValidationErrors([]);
    setIsDirty(false);
    setConfirmNewOpen(false);
    setSavedModalOpen(false);
    setSchoolModalOpen(false);
    setScaleModalOpen(false);
    setNotice(null);
  }, []);

  const handleSelectSchoolFromPortal = useCallback(
    (unidadEducativa: string) => {
      const target = schools.find(
        (s) =>
          s.unidadEducativa.trim().toUpperCase() ===
          unidadEducativa.trim().toUpperCase()
      );
      if (!target) return;
      const next: SchoolInfo = {
        ...target,
        gestion: school.gestion,
        nombreMaestro: session?.fullName ?? target.nombreMaestro,
      };
      setSchool(next);
      persistSchoolInfo(next);
    },
    [schools, school.gestion, session]
  );

  const handleSelectGestionFromPortal = useCallback((gestion: string) => {
    setSchool((prev) => {
      const next = { ...prev, gestion };
      persistSchoolInfo(next);
      return next;
    });
  }, []);

  const handleSelectCourse = useCallback(
    (grado: GradoName) => {
      const defaultCourse = defaultCourseForGrade(grado);
      const areas = getAreasForCourse(defaultCourse);
      setSelectedGrade(grado);
      setActiveRecordId(null);
      setStudent({
        codigoRude: '',
        apellidosNombres: '',
        anioEscolaridad: defaultCourse,
      });
      setGrades(createEmptyGrades(areas));
      setInformePromocion('');
      setInformePersonalizado(false);
      setValidationErrors([]);
      setIsDirty(false);
      setConfirmNewOpen(false);
      if (session) {
        setSchool((prev) => {
          const next = { ...prev, nombreMaestro: session.fullName };
          persistSchoolInfo(next);
          return next;
        });
      }
      setView('sheet');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [session]
  );

  const handleGoToPortal = useCallback(() => {
    setConfirmNewOpen(false);
    setView('portal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStudentChange = useCallback(
    (patch: Partial<StudentInfo>) => {
      setStudent((prev) => {
        const nextStudent = { ...prev, ...patch };
        if (patch.anioEscolaridad !== undefined) {
          const nextAreas = getAreasForCourse(nextStudent.anioEscolaridad);
          setGrades((prevGrades) => {
            const synced = ensureGradesForAreas(prevGrades, nextAreas);
            if (!informePersonalizado) {
              setInformePromocion(generarInformePromocion(synced, nextAreas));
            }
            return synced;
          });
        }
        return nextStudent;
      });
      setIsDirty(true);
      setValidationErrors((prev) =>
        prev.filter((err) => !(err.field in patch))
      );
    },
    [informePersonalizado]
  );

  const handleGradeChange = useCallback(
    (areaId: string, trimester: keyof TrimesterGrades, value: number) => {
      const activeAreas = getAreasForCourse(student.anioEscolaridad);
      setGrades((prev) => {
        const next: GradesMap = {
          ...prev,
          [areaId]: {
            ...(prev[areaId] ?? { t1: 0, t2: 0, t3: 0 }),
            [trimester]: value,
          },
        };
        if (!informePersonalizado) {
          setInformePromocion(generarInformePromocion(next, activeAreas));
        }
        return next;
      });
      setIsDirty(true);
      setValidationErrors((prev) =>
        prev.filter((err) => err.field !== 'grades')
      );
    },
    [informePersonalizado, student.anioEscolaridad]
  );

  const handleBulkGradesChange = useCallback(
    (updates: GradeUpdateItem[], noticeMessage?: string) => {
      if (updates.length === 0) return;
      const activeAreas = getAreasForCourse(student.anioEscolaridad);
      setGrades((prev) => {
        const next: GradesMap = { ...prev };
        for (const item of updates) {
          next[item.areaId] = {
            ...(next[item.areaId] ?? { t1: 0, t2: 0, t3: 0 }),
            [item.trimester]: item.value,
          };
        }
        if (!informePersonalizado) {
          setInformePromocion(generarInformePromocion(next, activeAreas));
        }
        return next;
      });
      setIsDirty(true);
      setValidationErrors((prev) =>
        prev.filter((err) => err.field !== 'grades')
      );
      if (noticeMessage) {
        showNotice('success', noticeMessage);
      }
    },
    [informePersonalizado, student.anioEscolaridad, showNotice]
  );

  const handleInformeChange = useCallback((value: string) => {
    setInformePromocion(value);
    setInformePersonalizado(true);
    setIsDirty(true);
  }, []);

  const handleResetInformeAuto = useCallback(() => {
    const activeAreas = getAreasForCourse(student.anioEscolaridad);
    setInformePersonalizado(false);
    setInformePromocion(generarInformePromocion(grades, activeAreas));
    setIsDirty(true);
  }, [grades, student.anioEscolaridad]);

  const handleSaveLibreta = useCallback(() => {
    const activeAreas = getAreasForCourse(student.anioEscolaridad);
    const errors = validarLibreta(student, grades, activeAreas);
    if (errors.length > 0) {
      setValidationErrors(errors);
      showNotice('error', errors[0].message);
      return;
    }

    const promedioGeneral = calcularPromedioGeneral(grades, activeAreas);
    const trimmedStudent: StudentInfo = {
      codigoRude: student.codigoRude.trim().toUpperCase(),
      apellidosNombres: student.apellidosNombres.trim().toUpperCase(),
      anioEscolaridad: student.anioEscolaridad.trim(),
    };
    const now = new Date().toISOString();

    const existingById = activeRecordId
      ? savedRecords.find((r) => r.id === activeRecordId)
      : undefined;
    const recordId = existingById?.id ?? `lib-${Date.now()}`;

    const record: LibretaRecord = {
      id: recordId,
      school: { ...school },
      student: trimmedStudent,
      grades: structuredClone(grades),
      informePromocion: informePersonalizado
        ? informePromocion.trim()
        : generarInformePromocion(grades, activeAreas),
      informePersonalizado,
      promedioGeneral,
      updatedAt: now,
      creadoPor: existingById?.creadoPor ?? session?.fullName ?? school.nombreMaestro,
      actualizadoPor: session?.fullName ?? school.nombreMaestro,
    };

    const nextRecords = existingById
      ? savedRecords.map((r) => (r.id === recordId ? record : r))
      : [record, ...savedRecords];

    setSavedRecords(nextRecords);
    persistLibretas(nextRecords);
    setStudent(trimmedStudent);
    setActiveRecordId(recordId);
    setValidationErrors([]);
    setIsDirty(false);
    showNotice(
      'success',
      existingById
        ? `Libreta actualizada: ${trimmedStudent.apellidosNombres}.`
        : `Libreta guardada: ${trimmedStudent.apellidosNombres}.`
    );
  }, [
    student,
    grades,
    activeRecordId,
    savedRecords,
    school,
    informePersonalizado,
    informePromocion,
    session,
    showNotice,
  ]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const resetToBlankSheet = useCallback(() => {
    const defaultCourse = defaultCourseForGrade(selectedGrade);
    const areas = getAreasForCourse(defaultCourse);
    setActiveRecordId(null);
    setStudent({
      codigoRude: '',
      apellidosNombres: '',
      anioEscolaridad: defaultCourse,
    });
    setGrades(createEmptyGrades(areas));
    setInformePromocion('');
    setInformePersonalizado(false);
    setValidationErrors([]);
    setIsDirty(false);
    setConfirmNewOpen(false);
    showNotice('info', 'Nueva libreta en blanco lista para llenar.');
  }, [selectedGrade, showNotice]);

  const handleRequestNew = useCallback(() => {
    if (isDirty) {
      setConfirmNewOpen(true);
    } else {
      resetToBlankSheet();
    }
  }, [isDirty, resetToBlankSheet]);

  const handleLoadRecord = useCallback(
    (record: LibretaRecord) => {
      const nextAreas = getAreasForCourse(record.student.anioEscolaridad);
      const recordGrade = extractGradeFromCourse(record.student.anioEscolaridad);
      const syncedSchool: SchoolInfo = {
        ...record.school,
        nombreMaestro: session?.fullName ?? record.school.nombreMaestro,
      };
      setSchool(syncedSchool);
      persistSchoolInfo(syncedSchool);
      setSchools((prev) => {
        const exists = prev.some(
          (s) =>
            s.unidadEducativa.trim().toUpperCase() ===
            syncedSchool.unidadEducativa.trim().toUpperCase()
        );
        if (exists) return prev;
        const next = [...prev, syncedSchool];
        persistSchoolsList(next);
        return next;
      });
      setSelectedGrade(recordGrade);
      setStudent({ ...record.student });
      setGrades(ensureGradesForAreas(structuredClone(record.grades), nextAreas));
      setInformePromocion(record.informePromocion);
      setInformePersonalizado(record.informePersonalizado);
      setActiveRecordId(record.id);
      setValidationErrors([]);
      setIsDirty(false);
      setSavedModalOpen(false);
      setConfirmNewOpen(false);
      setView('sheet');
      showNotice('success', `Libreta cargada: ${record.student.apellidosNombres}.`);
    },
    [session, showNotice]
  );

  const handleDuplicateRecord = useCallback(
    (record: LibretaRecord) => {
      const copy: LibretaRecord = {
        ...structuredClone(record),
        id: `lib-${Date.now()}`,
        student: {
          ...record.student,
          apellidosNombres: `${record.student.apellidosNombres} (COPIA)`,
        },
        updatedAt: new Date().toISOString(),
      };
      const next = [copy, ...savedRecords];
      setSavedRecords(next);
      persistLibretas(next);
      showNotice('info', `Copia creada: ${copy.student.apellidosNombres}.`);
    },
    [savedRecords, showNotice]
  );

  const handleDeleteRecord = useCallback(
    (id: string) => {
      const next = savedRecords.filter((r) => r.id !== id);
      setSavedRecords(next);
      persistLibretas(next);
      if (activeRecordId === id) {
        setActiveRecordId(null);
      }
      showNotice('info', 'Libreta eliminada del almacenamiento local.');
    },
    [savedRecords, activeRecordId, showNotice]
  );

  const handleOpenEditSchool = useCallback(() => {
    setSchoolModalOpen(true);
  }, []);

  const handleSaveSchool = useCallback(
    (nextSchool: SchoolInfo) => {
      const oldName = school.unidadEducativa.trim().toUpperCase();

      setSchools((prev) => {
        const existingIdx = prev.findIndex(
          (s) => s.unidadEducativa.trim().toUpperCase() === oldName
        );
        const updated =
          existingIdx >= 0
            ? prev.map((s, idx) => (idx === existingIdx ? nextSchool : s))
            : [...prev, nextSchool];
        persistSchoolsList(updated);
        return updated;
      });

      setSchool(nextSchool);
      persistSchoolInfo(nextSchool);
      showNotice('success', 'Datos de la Unidad Educativa actualizados.');
    },
    [school.unidadEducativa, showNotice]
  );

  const handleExportJson = useCallback(() => {
    exportLibretasJson(savedRecords);
    showNotice('info', 'Respaldo JSON descargado.');
  }, [savedRecords, showNotice]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const imported = parseImportedLibretas(text);
        if (imported.length === 0) {
          showNotice('error', 'El archivo no contiene libretas válidas.');
          return;
        }
        const byId = new Map<string, LibretaRecord>();
        for (const rec of savedRecords) byId.set(rec.id, rec);
        for (const rec of imported) byId.set(rec.id, rec);
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        setSavedRecords(merged);
        persistLibretas(merged);
        showNotice(
          'success',
          `${imported.length} libreta(s) importada(s) correctamente.`
        );
      } catch {
        showNotice('error', 'No se pudo leer el archivo JSON de respaldo.');
      }
    },
    [savedRecords, showNotice]
  );

  // Keyboard shortcuts: Ctrl+S to save when editing a sheet
  useEffect(() => {
    if (!session || view !== 'sheet') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveLibreta();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session, view, handleSaveLibreta]);

  // All libretas belonging to the selected Unidad Educativa are shared across teachers
  const activeSchoolKey = school.unidadEducativa.trim().toUpperCase();
  const schoolRecords = savedRecords.filter(
    (rec) => rec.school.unidadEducativa.trim().toUpperCase() === activeSchoolKey
  );

  // Stage 1: Teacher Login
  if (!session) {
    return <LoginScreen onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className="min-h-screen bg-[#F1F2EF] text-slate-900 print:min-h-0 print:bg-white">
      <TopBar
        mode={view}
        teacherName={session.fullName}
        savedCount={schoolRecords.length}
        onGoToPortal={handleGoToPortal}
        onFocusSheet={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onOpenSaved={() => setSavedModalOpen(true)}
        onOpenSchool={handleOpenEditSchool}
        onOpenScale={() => setScaleModalOpen(true)}
        onPrint={handlePrint}
        onLogout={handleLogout}
      />

      {view === 'portal' ? (
        <>
          {notice && (
            <div className="mx-auto max-w-[1120px] px-4 pt-5 sm:px-6">
              <div
                role="status"
                aria-live="polite"
                className={`no-print flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-sm ${
                  notice.tone === 'error'
                    ? 'border-red-200 bg-red-50 text-red-900'
                    : notice.tone === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-slate-200 bg-white text-slate-800'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="shrink-0 text-xs font-medium underline underline-offset-2 opacity-80 hover:opacity-100"
                >
                  Ocultar
                </button>
              </div>
            </div>
          )}

          <TeacherPortal
            teacher={session}
            schools={schools}
            selectedSchool={school}
            selectedGestion={school.gestion}
            savedRecords={schoolRecords}
            onSelectSchool={handleSelectSchoolFromPortal}
            onSelectGestion={handleSelectGestionFromPortal}
            onEditSchool={handleOpenEditSchool}
            onSelectCourse={handleSelectCourse}
          />
        </>
      ) : (
        <main className="mx-auto max-w-[1280px] px-3 py-5 sm:px-6 sm:py-7 print:max-w-none print:p-0">
          {/* Inline Validation / Feedback Banner (screen only) */}
          {notice && (
            <div
              role="status"
              aria-live="polite"
              className={`no-print mb-4 flex items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-sm ${
                notice.tone === 'error'
                  ? 'border-red-200 bg-red-50 text-red-900'
                  : notice.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="shrink-0 text-xs font-medium underline underline-offset-2 opacity-80 hover:opacity-100"
              >
                Ocultar
              </button>
            </div>
          )}

          {/* Unsaved changes confirmation bar */}
          {confirmNewOpen && (
            <div
              role="alert"
              className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-950"
            >
              <span>
                Hay cambios sin guardar en la libreta actual. ¿Desea crear una nueva libreta en blanco?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetToBlankSheet}
                  className="rounded-md bg-amber-900 px-3 py-1 text-xs font-medium text-white hover:bg-amber-800"
                >
                  Sí, nueva libreta
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmNewOpen(false)}
                  className="rounded-md border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-950 hover:bg-amber-100"
                >
                  Seguir editando
                </button>
              </div>
            </div>
          )}

          {/* Official Report Card Sheet */}
          <LibretaSheet
            school={school}
            student={student}
            selectedGrade={selectedGrade}
            grades={grades}
            informePromocion={informePromocion}
            informePersonalizado={informePersonalizado}
            validationErrors={validationErrors}
            onStudentChange={handleStudentChange}
            onGradeChange={handleGradeChange}
            onBulkGradesChange={handleBulkGradesChange}
            onInformeChange={handleInformeChange}
            onResetInformeAuto={handleResetInformeAuto}
          />

          {/* Core Document Action Bar */}
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleGoToPortal}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Cursos</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Imprimir</span>
              </button>

              <button
                type="button"
                onClick={handleSaveLibreta}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#162C49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Guardar Libreta</span>
              </button>

              <button
                type="button"
                onClick={() => setSavedModalOpen(true)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <FolderOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Cargar Libretas</span>
              </button>

              <button
                type="button"
                onClick={handleRequestNew}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <FilePlus2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Nueva</span>
              </button>

              <button
                type="button"
                onClick={handleOpenEditSchool}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 md:hidden"
              >
                <Settings2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Institución</span>
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Plan: {getCurriculumForCourse(student.anioEscolaridad).label}
              <span className="mx-1.5" aria-hidden="true">·</span>
              Mínimo de aprobación: 51
              <span className="mx-1.5" aria-hidden="true">·</span>
              {schoolRecords.length} guardada{schoolRecords.length === 1 ? '' : 's'}
              {isDirty ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span className="font-medium text-amber-800">Cambios sin guardar</span>
                </>
              ) : null}
            </p>
          </div>
        </main>
      )}

      <footer className="no-print mx-auto max-w-[1280px] px-4 pb-8 pt-2 text-xs text-slate-500 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4">
          <span>
            Educación Secundaria Comunitaria Productiva · Formato de Libreta Escolar Electrónica
          </span>
          <button
            type="button"
            onClick={() => setScaleModalOpen(true)}
            className="text-slate-600 underline underline-offset-2 hover:text-slate-900"
          >
            Escala ED / DA / DO / DP y atajos
          </button>
        </div>
      </footer>

      <SavedLibretasModal
        isOpen={savedModalOpen}
        activeUnidadEducativa={school.unidadEducativa}
        records={schoolRecords}
        activeRecordId={activeRecordId}
        onClose={() => setSavedModalOpen(false)}
        onLoadRecord={handleLoadRecord}
        onDuplicateRecord={handleDuplicateRecord}
        onDeleteRecord={handleDeleteRecord}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
      />

      <SchoolSettingsModal
        isOpen={schoolModalOpen}
        school={school}
        onClose={() => setSchoolModalOpen(false)}
        onSave={handleSaveSchool}
      />

      <EscalaModal
        isOpen={scaleModalOpen}
        onClose={() => setScaleModalOpen(false)}
      />
    </div>
  );
}
