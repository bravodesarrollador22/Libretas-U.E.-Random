import React from 'react';
import { Cloud, CloudOff, LogOut, Printer } from 'lucide-react';
import { CloudStatus } from './CloudAccessModal';

interface TopBarProps {
  mode?: 'portal' | 'sheet';
  teacherName: string;
  savedCount: number;
  cloudStatus: CloudStatus;
  pendingRequestsCount?: number;
  onGoToPortal: () => void;
  onFocusSheet: () => void;
  onOpenSaved: () => void;
  onOpenSchool: () => void;
  onOpenScale: () => void;
  onOpenCloud: () => void;
  onPrint: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode = 'sheet',
  teacherName,
  savedCount,
  cloudStatus,
  pendingRequestsCount = 0,
  onGoToPortal,
  onFocusSheet,
  onOpenSaved,
  onOpenSchool,
  onOpenScale,
  onOpenCloud,
  onPrint,
  onLogout,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={onGoToPortal}
          className="font-doc shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
        >
          Libreta Escolar
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex"
        >
          <button
            type="button"
            onClick={onGoToPortal}
            className={`shrink-0 whitespace-nowrap border-b-2 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] ${
              mode === 'portal'
                ? 'border-[#1E3A5F] text-slate-900'
                : 'border-transparent hover:border-slate-300 hover:text-slate-900'
            }`}
          >
            Cursos
          </button>
          {mode === 'sheet' && (
            <button
              type="button"
              onClick={onFocusSheet}
              className="shrink-0 whitespace-nowrap border-b-2 border-[#1E3A5F] py-1 text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
            >
              Hoja Actual
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSaved}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
          >
            Guardadas ({savedCount})
          </button>
          <button
            type="button"
            onClick={onOpenSchool}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
          >
            Institución
          </button>
          <button
            type="button"
            onClick={onOpenScale}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
          >
            Escala
          </button>
          <button
            type="button"
            onClick={onOpenCloud}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent py-1 transition-colors hover:border-slate-300 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] ${
              pendingRequestsCount > 0
                ? 'font-semibold text-amber-800'
                : cloudStatus === 'connected'
                ? 'text-emerald-800'
                : ''
            }`}
          >
            {cloudStatus === 'connected' ? (
              <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <CloudOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>
              {pendingRequestsCount > 0
                ? `Nube (${pendingRequestsCount})`
                : 'Nube'}
            </span>
          </button>
        </nav>

        {/* Zone 3: Teacher name, Logout, and primary Print action */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <span
            title={teacherName}
            className="hidden max-w-[190px] truncate text-xs font-medium text-slate-600 lg:inline"
          >
            {teacherName}
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
          {mode === 'sheet' && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-[#1E3A5F] px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#162C49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] sm:px-4 sm:py-2 sm:text-sm"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

