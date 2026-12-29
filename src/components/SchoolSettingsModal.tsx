import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  DEFAULT_SCHOOL_INFO,
  DEPARTAMENTO_OPTIONS,
  DEPENDENCIA_OPTIONS,
} from '../data/curriculum';
import { SchoolInfo } from '../types/libreta';

interface SchoolSettingsModalProps {
  isOpen: boolean;
  school: SchoolInfo;
  onClose: () => void;
  onSave: (next: SchoolInfo) => void;
}

export const SchoolSettingsModal: React.FC<SchoolSettingsModalProps> = ({
  isOpen,
  school,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<SchoolInfo>(school);

  useEffect(() => {
    if (isOpen) {
      setDraft(school);
    }
  }, [isOpen, school]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      unidadEducativa: draft.unidadEducativa.trim().toUpperCase(),
      distritoEducativo: draft.distritoEducativo.trim().toUpperCase(),
      turno: draft.turno.trim().toUpperCase(),
      departamento: draft.departamento.trim().toUpperCase(),
      dependencia: draft.dependencia.trim().toUpperCase(),
      gestion: draft.gestion.trim(),
      nombreMaestro: draft.nombreMaestro.trim().toUpperCase(),
      nombreDirector: draft.nombreDirector.trim().toUpperCase(),
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="school-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="school-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Datos de la Unidad Educativa
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Se reflejan en el encabezado oficial y al imprimir
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuración de institución"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 px-5 py-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="school-ue"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Unidad Educativa (SIE y nombre)
            </label>
            <input
              id="school-ue"
              type="text"
              required
              value={draft.unidadEducativa}
              onChange={(e) =>
                setDraft({ ...draft, unidadEducativa: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="school-distrito"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Distrito Educativo
            </label>
            <input
              id="school-distrito"
              type="text"
              required
              value={draft.distritoEducativo}
              onChange={(e) =>
                setDraft({ ...draft, distritoEducativo: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="school-departamento"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Departamento
            </label>
            <select
              id="school-departamento"
              value={draft.departamento}
              onChange={(e) =>
                setDraft({ ...draft, departamento: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            >
              {DEPARTAMENTO_OPTIONS.map((dep) => (
                <option key={dep} value={dep}>
                  {dep}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="school-turno"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Turno
            </label>
            <input
              id="school-turno"
              type="text"
              required
              value={draft.turno}
              onChange={(e) => setDraft({ ...draft, turno: e.target.value })}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="school-dependencia"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Dependencia
            </label>
            <select
              id="school-dependencia"
              value={draft.dependencia}
              onChange={(e) =>
                setDraft({ ...draft, dependencia: e.target.value })
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            >
              {DEPENDENCIA_OPTIONS.map((dep) => (
                <option key={dep} value={dep}>
                  {dep}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="school-gestion"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Gestión
            </label>
            <input
              id="school-gestion"
              type="text"
              required
              maxLength={4}
              value={draft.gestion}
              onChange={(e) => setDraft({ ...draft, gestion: e.target.value })}
              className="font-num w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div className="hidden sm:block" />

          <div>
            <label
              htmlFor="school-maestro"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Maestra / Maestro (opcional)
            </label>
            <input
              id="school-maestro"
              type="text"
              value={draft.nombreMaestro}
              onChange={(e) =>
                setDraft({ ...draft, nombreMaestro: e.target.value })
              }
              placeholder="Se imprime bajo la firma"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="school-director"
              className="mb-1 block text-xs font-medium text-slate-700"
            >
              Director/a (opcional)
            </label>
            <input
              id="school-director"
              type="text"
              value={draft.nombreDirector}
              onChange={(e) =>
                setDraft({ ...draft, nombreDirector: e.target.value })
              }
              placeholder="Se imprime bajo la firma"
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={() => setDraft({ ...DEFAULT_SCHOOL_INFO })}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Valores iniciales</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#162C49]"
            >
              Aplicar cambios
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
