import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCourseOptionsForGrade,
  getCurriculumForCourse,
  SCHOOL_LOGO_URL,
} from '../data/curriculum';
import {
  GradoName,
  GradesMap,
  SchoolInfo,
  StudentInfo,
  TrimesterGrades,
  ValidationError,
} from '../types/libreta';
import {
  calcularPromedioGeneral,
  calcularPromedioMateria,
  getValuationBand,
  hasAnyEnteredGrade,
  numeroALetras,
  parseClipboardGrades,
  PASSING_GRADE,
  sanitizeGradeInput,
} from '../utils/libreta';

export interface GradeUpdateItem {
  areaId: string;
  trimester: keyof TrimesterGrades;
  value: number;
}

interface LibretaSheetProps {
  school: SchoolInfo;
  student: StudentInfo;
  selectedGrade?: GradoName | null;
  grades: GradesMap;
  informePromocion: string;
  informePersonalizado: boolean;
  validationErrors: ValidationError[];
  onStudentChange: (patch: Partial<StudentInfo>) => void;
  onGradeChange: (
    areaId: string,
    trimester: keyof TrimesterGrades,
    value: number
  ) => void;
  onBulkGradesChange: (updates: GradeUpdateItem[], noticeMessage?: string) => void;
  onInformeChange: (value: string) => void;
  onResetInformeAuto: () => void;
}

interface CellCoord {
  row: number;
  col: number;
}

interface SelectionRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

const TRIMESTER_KEYS: Array<{ key: keyof TrimesterGrades; short: string; label: string }> = [
  { key: 't1', short: '1er Trim.', label: '1er Trimestre' },
  { key: 't2', short: '2do Trim.', label: '2do Trimestre' },
  { key: 't3', short: '3er Trim.', label: '3er Trimestre' },
];

function normalizeRect(a: CellCoord, b: CellCoord): SelectionRect {
  return {
    r1: Math.min(a.row, b.row),
    c1: Math.min(a.col, b.col),
    r2: Math.max(a.row, b.row),
    c2: Math.max(a.col, b.col),
  };
}

export const LibretaSheet: React.FC<LibretaSheetProps> = ({
  school,
  student,
  selectedGrade = null,
  grades,
  informePromocion,
  informePersonalizado,
  validationErrors,
  onStudentChange,
  onGradeChange,
  onBulkGradesChange,
  onInformeChange,
  onResetInformeAuto,
}) => {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const tableContainerRef = useRef<HTMLDivElement | null>(null);

  const [anchorCell, setAnchorCell] = useState<CellCoord | null>(null);
  const [selectionRect, setSelectionRect] = useState<SelectionRect | null>(null);
  const [selectedCols, setSelectedCols] = useState<number[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const curriculum = useMemo(
    () =>
      getCurriculumForCourse(
        student.anioEscolaridad || (selectedGrade ? `${selectedGrade} DE SECUNDARIA` : '')
      ),
    [student.anioEscolaridad, selectedGrade]
  );
  const courseParallelOptions = useMemo(
    () => getCourseOptionsForGrade(selectedGrade),
    [selectedGrade]
  );
  const activeAreas = useMemo(
    () => curriculum.fields.flatMap((field) => field.areas),
    [curriculum]
  );

  // Clear selection when course changes row count
  useEffect(() => {
    setAnchorCell(null);
    setSelectionRect(null);
    setSelectedCols([]);
    setIsDragging(false);
  }, [curriculum.id]);

  // Stop dragging if mouse released anywhere on window
  useEffect(() => {
    if (!isDragging) return;
    const stop = () => setIsDragging(false);
    window.addEventListener('mouseup', stop);
    return () => window.removeEventListener('mouseup', stop);
  }, [isDragging]);

  const anyGradeEntered = hasAnyEnteredGrade(grades, activeAreas);
  const promedioGeneral = calcularPromedioGeneral(grades, activeAreas);
  const promedioGeneralLiteral = numeroALetras(promedioGeneral);

  const hasFieldError = (field: ValidationError['field']) =>
    validationErrors.some((err) => err.field === field);

  const isCellSelected = useCallback(
    (row: number, col: number): boolean => {
      if (selectedCols.includes(col)) return true;
      if (!selectionRect) return false;
      return (
        row >= selectionRect.r1 &&
        row <= selectionRect.r2 &&
        col >= selectionRect.c1 &&
        col <= selectionRect.c2
      );
    },
    [selectedCols, selectionRect]
  );

  const selectedCellsList = useMemo((): CellCoord[] => {
    const coords: CellCoord[] = [];
    for (let r = 0; r < activeAreas.length; r++) {
      for (let c = 0; c < 3; c++) {
        if (isCellSelected(r, c)) {
          coords.push({ row: r, col: c });
        }
      }
    }
    return coords;
  }, [activeAreas.length, isCellSelected]);

  const hasMultiSelection = selectedCellsList.length > 1 || selectedCols.length > 0;

  const clearSelection = useCallback(() => {
    setAnchorCell(null);
    setSelectionRect(null);
    setSelectedCols([]);
  }, []);

  const focusCell = (rowIndex: number, colIndex: number) => {
    const totalRows = activeAreas.length;
    const clampedRow = Math.max(0, Math.min(totalRows - 1, rowIndex));
    const clampedCol = Math.max(0, Math.min(2, colIndex));
    const flatIdx = clampedRow * 3 + clampedCol;
    const el = inputRefs.current[flatIdx];
    if (el) {
      el.focus();
      el.select();
    }
  };

  const handleSelectAllGradeColumns = () => {
    setSelectedCols([0, 1, 2]);
    setSelectionRect({
      r1: 0,
      c1: 0,
      r2: activeAreas.length - 1,
      c2: 2,
    });
    setAnchorCell({ row: 0, col: 0 });
    tableContainerRef.current?.focus();
  };

  const handleSelectColumnHeader = (colIdx: number, e: React.MouseEvent) => {
    if (e.ctrlKey || e.metaKey) {
      setSelectionRect(null);
      setSelectedCols((prev) =>
        prev.includes(colIdx)
          ? prev.filter((c) => c !== colIdx)
          : [...prev, colIdx].sort((a, b) => a - b)
      );
      setAnchorCell({ row: 0, col: colIdx });
    } else if (e.shiftKey && anchorCell) {
      const c1 = Math.min(anchorCell.col, colIdx);
      const c2 = Math.max(anchorCell.col, colIdx);
      const rangeCols: number[] = [];
      for (let c = c1; c <= c2; c++) rangeCols.push(c);
      setSelectedCols(rangeCols);
      setSelectionRect({
        r1: 0,
        c1,
        r2: activeAreas.length - 1,
        c2,
      });
    } else {
      setSelectedCols([colIdx]);
      setSelectionRect({
        r1: 0,
        c1: colIdx,
        r2: activeAreas.length - 1,
        c2: colIdx,
      });
      setAnchorCell({ row: 0, col: colIdx });
    }
    tableContainerRef.current?.focus();
  };

  const handleCellMouseDown = (
    e: React.MouseEvent<HTMLInputElement>,
    rowIdx: number,
    colIdx: number
  ) => {
    if (e.button !== 0) return;
    if (e.shiftKey && anchorCell) {
      e.preventDefault();
      setSelectedCols([]);
      setSelectionRect(normalizeRect(anchorCell, { row: rowIdx, col: colIdx }));
      return;
    }
    setSelectedCols([]);
    const coord = { row: rowIdx, col: colIdx };
    setAnchorCell(coord);
    setSelectionRect({ r1: rowIdx, c1: colIdx, r2: rowIdx, c2: colIdx });
    setIsDragging(true);
  };

  const handleCellMouseEnter = (rowIdx: number, colIdx: number) => {
    if (!isDragging || !anchorCell) return;
    setSelectedCols([]);
    setSelectionRect(normalizeRect(anchorCell, { row: rowIdx, col: colIdx }));
  };

  const handleClearSelectedCells = useCallback(() => {
    if (selectedCellsList.length === 0) return;
    const updates: GradeUpdateItem[] = selectedCellsList.map(({ row, col }) => ({
      areaId: activeAreas[row].id,
      trimester: TRIMESTER_KEYS[col].key,
      value: 0,
    }));
    onBulkGradesChange(
      updates,
      `Se limpiaron ${updates.length} calificaciones seleccionadas.`
    );
  }, [selectedCellsList, activeAreas, onBulkGradesChange]);

  const applyPastedText = useCallback(
    (text: string, startCoord?: CellCoord) => {
      const matrix = parseClipboardGrades(text);
      if (matrix.length === 0) return false;

      const sortedCols = [...selectedCols].sort((a, b) => a - b);
      const startRow =
        selectedCellsList.length > 0
          ? selectedCellsList[0].row
          : startCoord?.row ?? anchorCell?.row ?? 0;
      const startCol =
        sortedCols.length > 0
          ? sortedCols[0]
          : selectedCellsList.length > 0
          ? Math.min(...selectedCellsList.map((c) => c.col))
          : startCoord?.col ?? anchorCell?.col ?? 0;

      const updates: GradeUpdateItem[] = [];

      // Case 1: User pasted a single column list across multiple explicitly selected columns -> fill each selected column or row-wise sequentially
      if (
        matrix.length === 1 &&
        matrix[0].length === 1 &&
        selectedCellsList.length > 1
      ) {
        const value = matrix[0][0];
        for (const coord of selectedCellsList) {
          updates.push({
            areaId: activeAreas[coord.row].id,
            trimester: TRIMESTER_KEYS[coord.col].key,
            value,
          });
        }
      } else {
        // Standard Excel/Sheets rectangular paste starting at top-left selected cell
        for (let rOffset = 0; rOffset < matrix.length; rOffset++) {
          const targetRow = startRow + rOffset;
          if (targetRow >= activeAreas.length) break;
          const rowValues = matrix[rOffset];

          for (let cOffset = 0; cOffset < rowValues.length; cOffset++) {
            const targetCol =
              sortedCols.length > 1 && rowValues.length <= sortedCols.length
                ? sortedCols[cOffset]
                : startCol + cOffset;
            if (targetCol === undefined || targetCol > 2) continue;
            updates.push({
              areaId: activeAreas[targetRow].id,
              trimester: TRIMESTER_KEYS[targetCol].key,
              value: rowValues[cOffset],
            });
          }
        }
      }

      if (updates.length > 0) {
        onBulkGradesChange(
          updates,
          `Se pegaron ${updates.length} calificaci${updates.length === 1 ? 'ón' : 'ones'} en la planilla.`
        );
        return true;
      }
      return false;
    },
    [selectedCols, selectedCellsList, anchorCell, activeAreas, onBulkGradesChange]
  );

  const handleTablePaste = (
    e: React.ClipboardEvent,
    cellCoord?: CellCoord
  ) => {
    const text = e.clipboardData.getData('text/plain');
    if (!text) return;
    const isMultiValue = /[\t\n\r;,]/.test(text.trim()) || selectedCellsList.length > 1;
    if (!isMultiValue && cellCoord) {
      // Let single-number paste happen naturally inside a single input
      return;
    }
    e.preventDefault();
    applyPastedText(text, cellCoord);
  };

  const handleTableCopy = (e: React.ClipboardEvent) => {
    if (selectedCellsList.length <= 1) return;
    e.preventDefault();
    const minRow = Math.min(...selectedCellsList.map((c) => c.row));
    const maxRow = Math.max(...selectedCellsList.map((c) => c.row));
    const activeCols =
      selectedCols.length > 0
        ? [...selectedCols].sort((a, b) => a - b)
        : Array.from(
            {
              length:
                Math.max(...selectedCellsList.map((c) => c.col)) -
                Math.min(...selectedCellsList.map((c) => c.col)) +
                1,
            },
            (_, i) => Math.min(...selectedCellsList.map((c) => c.col)) + i
          );

    const lines: string[] = [];
    for (let r = minRow; r <= maxRow; r++) {
      const areaId = activeAreas[r].id;
      const g = grades[areaId] ?? { t1: 0, t2: 0, t3: 0 };
      const line = activeCols
        .map((c) => String(g[TRIMESTER_KEYS[c].key] ?? 0))
        .join('\t');
      lines.push(line);
    }
    e.clipboardData.setData('text/plain', lines.join('\n'));
  };

  const handleContainerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && (selectedCellsList.length > 0 || selectedCols.length > 0)) {
      e.preventDefault();
      clearSelection();
      return;
    }
    if (
      (e.key === 'Delete' || e.key === 'Backspace') &&
      hasMultiSelection &&
      !(e.target instanceof HTMLInputElement && selectedCellsList.length <= 1)
    ) {
      e.preventDefault();
      handleClearSelectedCells();
    }
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    rowIndex: number,
    colIndex: number
  ) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      clearSelection();
      return;
    }
    if (e.key === 'Enter' || e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedCols([]);
      const next = { row: Math.min(activeAreas.length - 1, rowIndex + 1), col: colIndex };
      setAnchorCell(next);
      setSelectionRect({ r1: next.row, c1: next.col, r2: next.row, c2: next.col });
      focusCell(next.row, next.col);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedCols([]);
      const next = { row: Math.max(0, rowIndex - 1), col: colIndex };
      setAnchorCell(next);
      setSelectionRect({ r1: next.row, c1: next.col, r2: next.row, c2: next.col });
      focusCell(next.row, next.col);
    } else if (
      e.key === 'ArrowRight' &&
      e.currentTarget.selectionEnd === e.currentTarget.value.length
    ) {
      if (colIndex < 2) {
        e.preventDefault();
        setSelectedCols([]);
        const next = { row: rowIndex, col: colIndex + 1 };
        setAnchorCell(next);
        setSelectionRect({ r1: next.row, c1: next.col, r2: next.row, c2: next.col });
        focusCell(next.row, next.col);
      }
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      if (colIndex > 0) {
        e.preventDefault();
        setSelectedCols([]);
        const next = { row: rowIndex, col: colIndex - 1 };
        setAnchorCell(next);
        setSelectionRect({ r1: next.row, c1: next.col, r2: next.row, c2: next.col });
        focusCell(next.row, next.col);
      }
    }
  };

  let runningRowIndex = -1;

  return (
    <article
      aria-label="Libreta Escolar Electrónica"
      className="print-sheet font-doc relative isolate mx-auto w-full overflow-hidden border border-slate-300 bg-white px-5 py-6 text-black shadow-sm sm:px-8 sm:py-8 lg:px-10"
    >
      {/* School Logo Background Watermark (Enlarged) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 flex items-center justify-center p-4 sm:p-8"
      >
        <img
          src={SCHOOL_LOGO_URL}
          alt=""
          className="h-[420px] w-[420px] max-w-[90%] select-none object-contain opacity-[0.12] print:h-[470px] print:w-[470px] print:opacity-[0.11] sm:h-[540px] sm:w-[540px]"
        />
      </div>

      {/* Foreground Official Document Content */}
      <div className="relative z-10">
        {/* Document Title */}
        <header className="mb-4 text-center">
          <h1 className="text-2xl font-bold leading-tight tracking-tight text-black sm:text-[26px]">
            Libreta Escolar Electrónica
          </h1>
          <p className="mt-0.5 text-[15px] font-bold text-black sm:text-base">
            Educación Secundaria Comunitaria Productiva
          </p>
        </header>

        {/* Institutional Metadata Header (Exact 2-column reference layout) */}
        <div className="mb-3 flex flex-col justify-between gap-1 text-[12.5px] leading-snug text-black sm:flex-row sm:items-start sm:gap-6 sm:text-[13px]">
          <div className="space-y-0.5">
            <p>
              <strong className="font-bold">Unidad Educativa:</strong>{' '}
              <span className="uppercase">{school.unidadEducativa}</span>
            </p>
            <p>
              <strong className="font-bold">Distrito Educativo:</strong>{' '}
              <span className="uppercase">{school.distritoEducativo}</span>
            </p>
            <p>
              <strong className="font-bold">Turno:</strong>{' '}
              <span className="uppercase">{school.turno}</span>
            </p>
          </div>

          <div className="space-y-0.5 sm:text-right">
            <p>
              <strong className="font-bold">Departamento:</strong>{' '}
              <span className="uppercase">{school.departamento}</span>
            </p>
            <p>
              <strong className="font-bold">Dependencia:</strong>{' '}
              <span className="uppercase">{school.dependencia}</span>
            </p>
            <p>
              <strong className="font-bold">Gestión:</strong>{' '}
              <span className="font-num font-semibold">{school.gestion}</span>
            </p>
          </div>
        </div>

        {/* Student Metadata Bar (Bordered strip matching screenshot) */}
        <div className="mb-0 grid grid-cols-1 gap-2 border border-black bg-white/50 px-3 py-2 text-[13px] md:grid-cols-12 md:items-center md:gap-4 md:border-b-0 print:border-b-0 print:bg-transparent">
          <div className="flex flex-col gap-0.5 md:col-span-3 md:flex-row md:items-center md:gap-2">
            <label
              htmlFor="codigo-rude"
              className="shrink-0 whitespace-nowrap font-bold text-black"
            >
              Código Rude:
            </label>
            <input
              id="codigo-rude"
              type="text"
              value={student.codigoRude}
              onChange={(e) => onStudentChange({ codigoRude: e.target.value })}
              placeholder="Ej. 819800452021456"
              aria-invalid={hasFieldError('codigoRude')}
              className={`print-input font-num w-full min-w-0 rounded-sm border px-2 py-1 text-[13px] uppercase text-black transition-colors placeholder:font-doc placeholder:normal-case placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white/80 focus:outline-none ${
                hasFieldError('codigoRude')
                  ? 'border-red-600 bg-red-50/50'
                  : 'border-slate-300 bg-white/70 hover:border-slate-400'
              }`}
            />
          </div>

          <div className="flex flex-col gap-0.5 md:col-span-5 md:flex-row md:items-center md:gap-2">
            <label
              htmlFor="apellidos-nombres"
              className="shrink-0 whitespace-nowrap font-bold text-black"
            >
              Apellidos y Nombres:
            </label>
            <input
              id="apellidos-nombres"
              type="text"
              value={student.apellidosNombres}
              onChange={(e) =>
                onStudentChange({ apellidosNombres: e.target.value.toUpperCase() })
              }
              placeholder="Ej. Mendoza Vargas Camila Sofía"
              aria-invalid={hasFieldError('apellidosNombres')}
              className={`print-input w-full min-w-0 rounded-sm border px-2 py-1 text-[13px] uppercase text-black transition-colors placeholder:normal-case placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white/80 focus:outline-none ${
                hasFieldError('apellidosNombres')
                  ? 'border-red-600 bg-red-50/50'
                  : 'border-slate-300 bg-white/70 hover:border-slate-400'
              }`}
            />
          </div>

          <div className="flex flex-col gap-0.5 md:col-span-4 md:flex-row md:items-center md:gap-2">
            <label
              htmlFor="anio-escolaridad"
              className="shrink-0 whitespace-nowrap font-bold text-black"
            >
              Año de Escolaridad:
            </label>
            <select
              id="anio-escolaridad"
              value={student.anioEscolaridad}
              onChange={(e) =>
                onStudentChange({ anioEscolaridad: e.target.value })
              }
              aria-invalid={hasFieldError('anioEscolaridad')}
              className={`print-select w-full min-w-0 rounded-sm border px-2 py-1 text-[13px] uppercase text-black transition-colors focus:border-[#1E3A5F] focus:bg-white/80 focus:outline-none ${
                hasFieldError('anioEscolaridad')
                  ? 'border-red-600 bg-red-50/50'
                  : 'border-slate-300 bg-white/70 hover:border-slate-400'
              }`}
            >
              <option value="">Seleccionar curso...</option>
              {courseParallelOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active Multi-Cell Selection Bar (screen only, visible when >1 cell selected) */}
        {hasMultiSelection && (
          <div
            role="status"
            className="no-print mb-1.5 mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#1E3A5F]/30 bg-[#1E3A5F]/5 px-3 py-1.5 font-sans text-xs text-[#1E3A5F]"
          >
            <span>
              <strong>{selectedCellsList.length}</strong> celdas seleccionadas · Presione{' '}
              <strong className="font-num">Ctrl+V</strong> para pegar notas desde Excel/Sheets o{' '}
              <strong className="font-num">Ctrl+C</strong> para copiar.
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleClearSelectedCells}
                className="font-medium underline underline-offset-2 hover:text-[#162C49]"
              >
                Limpiar (0)
              </button>
              <button
                type="button"
                onClick={clearSelection}
                className="font-medium underline underline-offset-2 hover:text-[#162C49]"
              >
                Deseleccionar
              </button>
            </div>
          </div>
        )}

        {/* Main Curriculum Grades Table */}
        <p className="no-print mt-2.5 mb-1.5 font-sans text-[11px] text-slate-500 md:hidden">
          Deslice la tabla horizontalmente para ver todos los trimestres y promedios.
        </p>
        <div
          ref={tableContainerRef}
          tabIndex={-1}
          onPaste={(e) => handleTablePaste(e)}
          onCopy={handleTableCopy}
          onKeyDown={handleContainerKeyDown}
          className="print-table-wrapper w-full overflow-x-auto outline-none"
        >
          <table className="w-full min-w-[760px] border-collapse border border-black bg-transparent text-[12px] text-black sm:text-[12.5px]">
            <thead>
              <tr>
                <th
                  rowSpan={2}
                  className="w-[26%] border border-black bg-transparent px-2.5 py-2 text-center font-bold"
                >
                  Campos de Saberes y Conocimientos
                </th>
                <th
                  rowSpan={2}
                  className="w-[25%] border border-black bg-transparent px-2.5 py-2 text-center font-bold"
                >
                  Áreas Curriculares
                </th>
                <th
                  colSpan={3}
                  title="Clic para seleccionar las 3 columnas de notas"
                  onClick={handleSelectAllGradeColumns}
                  className="cursor-pointer select-none border border-black bg-transparent px-2 py-1.5 text-center font-bold transition-colors hover:bg-[#1E3A5F]/10 print:cursor-default print:hover:bg-transparent"
                >
                  Valoración Cuantitativa
                </th>
                <th
                  colSpan={2}
                  className="border border-black bg-transparent px-2 py-1.5 text-center font-bold"
                >
                  Promedio Anual
                </th>
              </tr>
              <tr>
                {TRIMESTER_KEYS.map((trim, colIdx) => {
                  const colActive = selectedCols.includes(colIdx);
                  return (
                    <th
                      key={trim.key}
                      onClick={(e) => handleSelectColumnHeader(colIdx, e)}
                      title={`Clic para seleccionar ${trim.label} (Shift/Ctrl+Clic para varias columnas)`}
                      className={`w-[8%] cursor-pointer select-none border border-black px-1.5 py-1.5 text-center font-bold transition-colors print:cursor-default print:bg-transparent ${
                        colActive
                          ? 'bg-[#1E3A5F]/15 text-[#1E3A5F] print:text-black'
                          : 'bg-transparent hover:bg-[#1E3A5F]/10 print:hover:bg-transparent'
                      }`}
                    >
                      {trim.short}
                    </th>
                  );
                })}
                <th className="w-[8%] border border-black bg-transparent px-1.5 py-1.5 text-center font-bold">
                  Numeral
                </th>
                <th className="w-[17%] border border-black bg-transparent px-2 py-1.5 text-center font-bold">
                  Literal
                </th>
              </tr>
            </thead>

            <tbody>
              {curriculum.fields.map((field) =>
                field.areas.map((area, areaIdx) => {
                  runningRowIndex += 1;
                  const rowIdx = runningRowIndex;
                  const areaGrades = grades[area.id] ?? { t1: 0, t2: 0, t3: 0 };
                  const avg = calcularPromedioMateria(areaGrades);
                  const literal = numeroALetras(avg);
                  const band = getValuationBand(avg);
                  const isFailing =
                    anyGradeEntered && avg > 0 && avg < PASSING_GRADE;

                  return (
                    <tr
                      key={`${curriculum.id}-${area.id}`}
                      className="transition-colors hover:bg-slate-100/40 print:hover:bg-transparent"
                    >
                      {areaIdx === 0 && (
                        <th
                          rowSpan={field.areas.length}
                          scope="rowgroup"
                          className="border border-black bg-transparent px-2.5 py-1.5 text-center align-middle text-[12px] font-bold tracking-[0.01em] text-black"
                        >
                          {field.nombre}
                        </th>
                      )}
                      <td className="border border-black bg-transparent px-2.5 py-1 text-left font-normal uppercase text-black">
                        {area.nombre}
                      </td>

                      {TRIMESTER_KEYS.map((trim, colIdx) => {
                        const val = areaGrades[trim.key];
                        const cellFail =
                          anyGradeEntered && val > 0 && val < PASSING_GRADE;
                        const flatIdx = rowIdx * 3 + colIdx;
                        const selected = isCellSelected(rowIdx, colIdx) && hasMultiSelection;

                        return (
                          <td
                            key={trim.key}
                            data-selected={selected ? 'true' : undefined}
                            className={`border border-black p-0 text-center transition-colors print:bg-transparent ${
                              selected
                                ? 'bg-[#1E3A5F]/15 ring-1 ring-inset ring-[#1E3A5F]/50 print:ring-0'
                                : 'bg-transparent'
                            }`}
                          >
                            <input
                              ref={(el) => {
                                inputRefs.current[flatIdx] = el;
                              }}
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={100}
                              step={1}
                              value={val === 0 ? '0' : String(val)}
                              aria-label={`${area.nombre}, ${trim.label}`}
                              onFocus={(e) => e.target.select()}
                              onMouseDown={(e) =>
                                handleCellMouseDown(e, rowIdx, colIdx)
                              }
                              onMouseEnter={() =>
                                handleCellMouseEnter(rowIdx, colIdx)
                              }
                              onPaste={(e) => {
                                e.stopPropagation();
                                handleTablePaste(e, { row: rowIdx, col: colIdx });
                              }}
                              onChange={(e) =>
                                onGradeChange(
                                  area.id,
                                  trim.key,
                                  sanitizeGradeInput(e.target.value)
                                )
                              }
                              onKeyDown={(e) =>
                                handleCellKeyDown(e, rowIdx, colIdx)
                              }
                              className={`font-num h-7 w-full border-0 bg-transparent px-1 text-center text-[12.5px] focus:bg-[#1E3A5F]/10 focus:outline-2 focus:outline-inset focus:outline-[#1E3A5F] ${
                                cellFail
                                  ? 'print-grade-fail font-semibold text-red-700'
                                  : 'text-black'
                              }`}
                            />
                          </td>
                        );
                      })}

                      <td
                        title={band ? `${band.code}: ${band.label}` : undefined}
                        className={`font-num border border-black bg-transparent px-2 py-1 text-center text-[12.5px] ${
                          isFailing
                            ? 'print-grade-fail font-semibold text-red-700'
                            : avg >= 85 && anyGradeEntered
                            ? 'font-semibold text-black'
                            : 'text-black'
                        }`}
                      >
                        {avg}
                      </td>
                      <td
                        className={`border border-black bg-transparent px-2 py-1 text-center text-[11.5px] uppercase tracking-[0.01em] ${
                          isFailing
                            ? 'print-grade-fail font-semibold text-red-700'
                            : 'text-black'
                        }`}
                      >
                        {literal}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot>
              <tr className="bg-transparent">
                <th
                  colSpan={5}
                  scope="row"
                  className="border border-black px-3 py-2 text-center text-[12.5px] font-bold uppercase text-black"
                >
                  PROMEDIO GENERAL ANUAL
                </th>
                <td
                  data-testid="promedio-general-numeral"
                  className={`font-num border border-black px-2 py-2 text-center text-[13px] font-bold ${
                    anyGradeEntered && promedioGeneral < PASSING_GRADE
                      ? 'print-grade-fail text-red-700'
                      : 'text-black'
                  }`}
                >
                  {promedioGeneral}
                </td>
                <td
                  data-testid="promedio-general-literal"
                  className={`border border-black px-2 py-2 text-center text-[12px] font-bold uppercase ${
                    anyGradeEntered && promedioGeneral < PASSING_GRADE
                      ? 'print-grade-fail text-red-700'
                      : 'text-black'
                  }`}
                >
                  {promedioGeneralLiteral}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Informe de Promoción Box */}
        <div className="print-avoid-break border border-t-0 border-black bg-transparent px-3 py-2">
          <div className="mb-1 flex items-center justify-between gap-2">
            <label
              htmlFor="informe-promocion"
              className="text-[13px] font-bold text-black"
            >
              Informe de Promoción:
            </label>
            {informePersonalizado && (
              <button
                type="button"
                onClick={onResetInformeAuto}
                className="no-print font-sans text-xs font-medium text-[#1E3A5F] underline underline-offset-2 hover:text-[#162C49]"
              >
                Restablecer texto automático
              </button>
            )}
          </div>
          <textarea
            id="informe-promocion"
            rows={2}
            value={informePromocion}
            onChange={(e) => onInformeChange(e.target.value.toUpperCase())}
            placeholder="Se completará automáticamente al ingresar calificaciones o puede escribir observaciones..."
            className="print-input w-full resize-none rounded-sm border border-transparent bg-transparent py-0.5 text-[12.5px] uppercase leading-relaxed text-black placeholder:normal-case placeholder:text-slate-400 focus:border-[#1E3A5F] focus:bg-white/80 focus:px-2 focus:outline-none"
          />
        </div>

        {/* Signature Section (Exact 3-column layout matching reference screenshot) */}
        <div className="print-avoid-break mt-14 grid grid-cols-1 gap-10 px-2 pb-1 text-center text-[12.5px] text-black sm:mt-16 sm:grid-cols-3 sm:gap-8">
          <div>
            <div className="mx-auto mb-1.5 w-full max-w-[260px] border-t border-black" />
            <p className="font-normal">Maestra / Maestro</p>
            <p className="text-[12px]">Firma</p>
            {school.nombreMaestro.trim() !== '' && (
              <p className="mt-0.5 text-[11px] uppercase text-slate-700 print:text-black">
                {school.nombreMaestro}
              </p>
            )}
          </div>

          <div>
            <div className="mx-auto mb-1.5 w-full max-w-[260px] border-t border-black" />
            <p className="font-normal">Unidad Educativa</p>
            <p className="text-[12px]">Sello</p>
          </div>

          <div>
            <div className="mx-auto mb-1.5 w-full max-w-[260px] border-t border-black" />
            <p className="font-normal">Director/a</p>
            <p className="text-[12px]">Firma</p>
            {school.nombreDirector.trim() !== '' && (
              <p className="mt-0.5 text-[11px] uppercase text-slate-700 print:text-black">
                {school.nombreDirector}
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
};
