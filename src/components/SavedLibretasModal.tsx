import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  FolderOpen,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getAreasForCourse } from '../data/curriculum';
import { LibretaRecord } from '../types/libreta';
import {
  calcularPromedioGeneral,
  countFailedAreas,
  formatShortDate,
  hasAnyEnteredGrade,
  isStudentPromoted,
} from '../utils/libreta';

interface SavedLibretasModalProps {
  isOpen: boolean;
  activeUnidadEducativa?: string;
  records: LibretaRecord[];
  activeRecordId: string | null;
  onClose: () => void;
  onLoadRecord: (record: LibretaRecord) => void;
  onDuplicateRecord: (record: LibretaRecord) => void;
  onDeleteRecord: (id: string) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

export const SavedLibretasModal: React.FC<SavedLibretasModalProps> = ({
  isOpen,
  activeUnidadEducativa,
  records,
  activeRecordId,
  onClose,
  onLoadRecord,
  onDuplicateRecord,
  onDeleteRecord,
  onExportJson,
  onImportJson,
}) => {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'promovido' | 'reprobado'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesText =
        !q ||
        rec.student.apellidosNombres.toLowerCase().includes(q) ||
        rec.student.codigoRude.toLowerCase().includes(q) ||
        rec.student.anioEscolaridad.toLowerCase().includes(q);

      if (!matchesText) return false;
      if (statusFilter === 'all') return true;
      const areas = getAreasForCourse(rec.student.anioEscolaridad);
      const anyGrade = hasAnyEnteredGrade(rec.grades, areas);
      if (!anyGrade) return false;
      const promoted = isStudentPromoted(rec.grades, areas);
      return statusFilter === 'promovido' ? promoted : !promoted;
    });
  }, [records, query, statusFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="saved-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Libretas Guardadas
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {records.length} registro{records.length === 1 ? '' : 's'} compartidos
              {activeUnidadEducativa ? ` de ${activeUnidadEducativa}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar libretas guardadas"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-[#1E3A5F]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, RUDE o curso..."
              aria-label="Buscar libretas guardadas"
              className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filtrar por estado de promoción"
            className="flex items-center gap-1 rounded-md bg-slate-200/70 p-0.5"
          >
            {(
              [
                { key: 'all', label: 'Todas' },
                { key: 'promovido', label: 'Promovidos' },
                { key: 'reprobado', label: 'Reprobados' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderOpen
                className="mb-2 h-8 w-8 text-slate-300"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-slate-700">
                {records.length === 0
                  ? 'Todavía no hay libretas guardadas'
                  : 'No se encontraron libretas con ese filtro'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {records.length === 0
                  ? 'Complete los datos de un estudiante y presione Guardar Libreta.'
                  : 'Pruebe con otro nombre, código RUDE o estado.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {filtered.map((rec) => {
                const isActive = rec.id === activeRecordId;
                const areas = getAreasForCourse(rec.student.anioEscolaridad);
                const anyGrade = hasAnyEnteredGrade(rec.grades, areas);
                const failedCount = countFailedAreas(rec.grades, areas);
                const computedAverage = calcularPromedioGeneral(rec.grades, areas);
                const promoted = isStudentPromoted(rec.grades, areas);
                const statusText = !anyGrade
                  ? 'Sin notas'
                  : promoted && failedCount === 0
                  ? 'Promovido/a'
                  : promoted
                  ? `Promovido/a (${failedCount} reprob.)`
                  : failedCount > 0
                  ? `Reprobado/a (${failedCount})`
                  : `Reprobado/a (Prom. ${computedAverage})`;
                const isDeleting = confirmDeleteId === rec.id;

                return (
                  <li
                    key={rec.id}
                    className={`flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      isActive ? 'bg-slate-50/90 -mx-2 rounded-md px-2' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {rec.student.apellidosNombres}
                        </p>
                        {isActive && (
                          <span className="text-xs font-medium text-[#1E3A5F]">
                            En edición
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
                        <span className="font-num">{rec.student.codigoRude}</span>
                        <span aria-hidden="true">·</span>
                        <span>{rec.student.anioEscolaridad}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-num font-medium text-slate-700">
                          Prom. {computedAverage}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            anyGrade && !promoted
                              ? 'font-medium text-red-700'
                              : anyGrade && failedCount > 0
                              ? 'font-medium text-amber-800'
                              : anyGrade && promoted
                              ? 'font-medium text-emerald-700'
                              : 'text-slate-500'
                          }
                        >
                          {statusText}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(rec.updatedAt)}</span>
                        {(rec.actualizadoPor || rec.creadoPor) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              Por: {rec.actualizadoPor || rec.creadoPor}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {isDeleting ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteRecord(rec.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-md bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                          >
                            Confirmar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            Cancelar
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onLoadRecord(rec)}
                            className="rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#162C49]"
                          >
                            Cargar
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateRecord(rec)}
                            aria-label={`Duplicar libreta de ${rec.student.apellidosNombres}`}
                            title="Duplicar"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(rec.id)}
                            aria-label={`Eliminar libreta de ${rec.student.apellidosNombres}`}
                            title="Eliminar"
                            className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Backup Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportJson}
              disabled={records.length === 0}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Exportar respaldo</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Importar respaldo</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
