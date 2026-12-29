import React from 'react';
import {
  ArrowRight,
  Building2,
  Calendar,
  Cloud,
  CloudOff,
  PencilLine,
} from 'lucide-react';
import {
  COURSE_CATALOG,
  extractGradeFromCourse,
  GESTION_OPTIONS,
} from '../data/curriculum';
import {
  GradoName,
  LibretaRecord,
  SchoolInfo,
  TeacherSession,
} from '../types/libreta';
import { CloudStatus } from './CloudAccessModal';
import { CloudUnauthorizedReason } from '../services/firestoreService';

interface TeacherPortalProps {
  teacher: TeacherSession;
  schools: SchoolInfo[];
  selectedSchool: SchoolInfo;
  selectedGestion: string;
  savedRecords: LibretaRecord[];
  cloudStatus: CloudStatus;
  cloudEmail: string | null;
  unauthorizedReason?: CloudUnauthorizedReason | null;
  ownRequestStatus?: 'pending' | 'approved' | 'rejected' | null;
  pendingRequestsCount?: number;
  localOnlyCount: number;
  cloudBusy: boolean;
  onSelectSchool: (unidadEducativa: string) => void;
  onSelectGestion: (gestion: string) => void;
  onEditSchool: () => void;
  onSelectCourse: (grado: GradoName) => void;
  onOpenCloud: () => void;
  onConnectGoogle: () => void;
}

export const TeacherPortal: React.FC<TeacherPortalProps> = ({
  teacher,
  schools,
  selectedSchool,
  selectedGestion,
  savedRecords,
  cloudStatus,
  cloudEmail,
  unauthorizedReason,
  ownRequestStatus = null,
  pendingRequestsCount = 0,
  localOnlyCount,
  cloudBusy,
  onSelectSchool,
  onSelectGestion,
  onEditSchool,
  onSelectCourse,
  onOpenCloud,
  onConnectGoogle,
}) => {
  const gestionChoices = Array.from(
    new Set([selectedGestion, ...GESTION_OPTIONS])
  ).sort((a, b) => b.localeCompare(a));

  const countRecordsForGrade = (grado: GradoName): number =>
    savedRecords.filter((rec) => {
      const sameGrade = extractGradeFromCourse(rec.student.anioEscolaridad) === grado;
      const sameGestion = rec.school.gestion === selectedGestion;
      const sameSchool =
        rec.school.unidadEducativa.trim().toUpperCase() ===
        selectedSchool.unidadEducativa.trim().toUpperCase();
      return sameGrade && sameGestion && sameSchool;
    }).length;

  return (
    <main className="mx-auto max-w-[1120px] px-4 py-7 sm:px-6 sm:py-10">
      {/* Greeting */}
      <section className="mb-6 border-b border-slate-300/80 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#1E3A5F]">
          Portal Docente
        </p>
        <h1 className="font-doc mt-1.5 text-2xl font-bold leading-tight text-slate-900 sm:text-3xl">
          Bienvenido/a, {teacher.fullName}
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Seleccione la Unidad Educativa, la gestión escolar y el curso para abrir la libreta correspondiente.
        </p>
      </section>

      {/* Cloud Sync Banner */}
      <section
        aria-label="Estado de sincronización en la nube"
        className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
          cloudStatus === 'connected' && pendingRequestsCount > 0
            ? 'border-amber-300 bg-amber-50 text-amber-950'
            : cloudStatus === 'connected'
            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
            : cloudStatus === 'unauthorized'
            ? 'border-amber-200 bg-amber-50 text-amber-950'
            : 'border-slate-300 bg-white text-slate-800'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {cloudStatus === 'connected' ? (
            <Cloud
              className={`h-4 w-4 shrink-0 ${
                pendingRequestsCount > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
              aria-hidden="true"
            />
          ) : (
            <CloudOff className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          )}
          <span className="text-xs sm:text-sm">
            {cloudStatus === 'connected' ? (
              pendingRequestsCount > 0 ? (
                <>
                  <strong>
                    {pendingRequestsCount} solicitud{pendingRequestsCount === 1 ? '' : 'es'} de acceso pendiente{pendingRequestsCount === 1 ? '' : 's'}
                  </strong>{' '}
                  por aceptar o rechazar.
                </>
              ) : (
                <>
                  Base de datos sincronizada en la nube
                  {cloudEmail ? ` (${cloudEmail})` : ''}
                  {localOnlyCount > 0
                    ? ` · ${localOnlyCount} libreta(s) local(es) por subir`
                    : ''}
                </>
              )
            ) : cloudStatus === 'checking' ? (
              'Verificando acceso a la base de datos en la nube...'
            ) : cloudStatus === 'unauthorized' ? (
              unauthorizedReason === 'missing-email' ? (
                'Google no compartió el correo electrónico. Pulsa Administrar nube para volver a conectar.'
              ) : unauthorizedReason === 'unverified-email' ? (
                <>
                  El correo <strong>{cloudEmail}</strong> no figura como verificado en Google.
                </>
              ) : unauthorizedReason === 'inactive' ? (
                <>
                  La cuenta <strong>{cloudEmail}</strong> está suspendida temporalmente por Dirección.
                </>
              ) : ownRequestStatus === 'pending' ? (
                <>
                  Solicitud enviada para <strong>{cloudEmail}</strong>. Esperando que Dirección la acepte.
                </>
              ) : ownRequestStatus === 'rejected' ? (
                <>
                  La solicitud de <strong>{cloudEmail}</strong> fue rechazada por Dirección.
                </>
              ) : (
                <>
                  La cuenta <strong>{cloudEmail || 'seleccionada'}</strong> aún no está autorizada por Dirección para acceder a la nube.
                </>
              )
            ) : (
              'Conecte su cuenta de Google para guardar y sincronizar sus libretas en todos sus dispositivos.'
            )}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {cloudStatus === 'disconnected' || cloudStatus === 'error' ? (
            <button
              type="button"
              disabled={cloudBusy}
              onClick={onConnectGoogle}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#162C49] disabled:opacity-60"
            >
              <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{cloudBusy ? 'Conectando...' : 'Conectar nube (Google)'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCloud}
              className="rounded-md border border-current/20 bg-white/80 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-white"
            >
              {cloudStatus === 'connected' && pendingRequestsCount > 0
                ? 'Revisar solicitudes'
                : localOnlyCount > 0 && cloudStatus === 'connected'
                ? 'Subir libretas locales'
                : 'Administrar nube'}
            </button>
          )}
        </div>
      </section>

      {/* Step 1: Unidad Educativa & Gestión */}
      <section
        aria-labelledby="portal-step-1"
        className="mb-8 rounded-lg border border-slate-300 bg-white p-5 shadow-xs sm:p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2
            id="portal-step-1"
            className="text-sm font-bold text-slate-900"
          >
            1. Unidad Educativa y Gestión
          </h2>
          <div className="flex items-center gap-3 text-xs font-medium">
            <button
              type="button"
              onClick={onEditSchool}
              className="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-[#1E3A5F]"
            >
              <PencilLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editar datos</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <label
              htmlFor="portal-unidad-educativa"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Building2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Unidad Educativa</span>
            </label>
            <select
              id="portal-unidad-educativa"
              value={selectedSchool.unidadEducativa}
              onChange={(e) => onSelectSchool(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium uppercase text-slate-900 focus:border-[#1E3A5F] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F]"
            >
              {schools.map((sch) => (
                <option key={sch.unidadEducativa} value={sch.unidadEducativa}>
                  {sch.unidadEducativa}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label
              htmlFor="portal-gestion"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Calendar className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span>Gestión</span>
            </label>
            <select
              id="portal-gestion"
              value={selectedGestion}
              onChange={(e) => onSelectGestion(e.target.value)}
              className="font-num w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[#1E3A5F] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F]"
            >
              {gestionChoices.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Distrito: <strong className="font-medium uppercase text-slate-700">{selectedSchool.distritoEducativo}</strong>
          <span className="mx-1.5" aria-hidden="true">·</span>
          Departamento: <strong className="font-medium uppercase text-slate-700">{selectedSchool.departamento}</strong>
          <span className="mx-1.5" aria-hidden="true">·</span>
          Turno: <strong className="font-medium uppercase text-slate-700">{selectedSchool.turno}</strong>
          <span className="mx-1.5" aria-hidden="true">·</span>
          Dependencia: <strong className="font-medium uppercase text-slate-700">{selectedSchool.dependencia}</strong>
          {selectedSchool.nombreDirector.trim() !== '' && (
            <>
              <span className="mx-1.5" aria-hidden="true">·</span>
              Director/a: <strong className="font-medium uppercase text-slate-700">{selectedSchool.nombreDirector}</strong>
            </>
          )}
        </p>
      </section>

      {/* Step 2: Course List (1ro to 6to without parallel) */}
      <section aria-labelledby="portal-step-2">
        <div className="mb-4">
          <h2
            id="portal-step-2"
            className="text-sm font-bold text-slate-900"
          >
            2. Seleccione un curso
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Haga clic en un curso para abrir la libreta correspondiente.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {COURSE_CATALOG.map((course) => {
            const recordCount = countRecordsForGrade(course.grado);
            const [ordinal, ...rest] = course.shortLabel.split(' ');
            return (
              <button
                key={course.grado}
                type="button"
                onClick={() => onSelectCourse(course.grado)}
                className="group flex flex-col justify-between rounded-lg border border-slate-300 bg-white p-5 text-left transition-all hover:border-[#1E3A5F] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-doc text-2xl font-bold text-slate-900 transition-colors group-hover:text-[#1E3A5F]">
                      {ordinal}{' '}
                      <span className="text-lg font-semibold text-slate-700">
                        {rest.join(' ')}
                      </span>
                    </span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1E3A5F]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">
                    {course.levelLabel} · {course.areaCount} áreas curriculares
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-600">Abrir libreta</span>
                  <span className="font-num font-medium text-slate-500">
                    {recordCount === 0
                      ? 'Sin guardadas'
                      : `${recordCount} guardada${recordCount === 1 ? '' : 's'}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
