import React from 'react';
import { X } from 'lucide-react';

interface EscalaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SCALE_ROWS = [
  {
    code: 'ED',
    label: 'En Desarrollo (Reprobado)',
    range: '1 – 50',
    description: 'Requiere reforzamiento y acompañamiento pedagógico.',
  },
  {
    code: 'DA',
    label: 'Desarrollo Aceptable',
    range: '51 – 68',
    description: 'Alcanza los objetivos mínimos de aprendizaje del área.',
  },
  {
    code: 'DO',
    label: 'Desarrollo Óptimo',
    range: '69 – 84',
    description: 'Buen desempeño y consolidación de conocimientos.',
  },
  {
    code: 'DP',
    label: 'Desarrollo Pleno',
    range: '85 – 100',
    description: 'Desempeño sobresaliente en las dimensiones evaluadas.',
  },
];

export const EscalaModal: React.FC<EscalaModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scale-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="scale-modal-title"
            className="text-base font-semibold text-slate-900"
          >
            Escala de Valoración y Atajos
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar escala de valoración"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 px-5 py-4">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-2 pr-3">Sigla</th>
                <th className="py-2 pr-3">Rango</th>
                <th className="py-2">Valoración</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SCALE_ROWS.map((row) => (
                <tr key={row.code}>
                  <td
                    className={`font-num py-2.5 pr-3 font-semibold ${
                      row.code === 'ED' ? 'text-red-700' : 'text-slate-900'
                    }`}
                  >
                    {row.code}
                  </td>
                  <td className="font-num whitespace-nowrap py-2.5 pr-3 text-slate-700">
                    {row.range}
                  </td>
                  <td className="py-2.5">
                    <p className="font-medium text-slate-900">{row.label}</p>
                    <p className="text-xs text-slate-500">{row.description}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-600">
            <p className="mb-1.5 font-semibold text-slate-800">
              Regla de promoción
            </p>
            <p className="mb-3 leading-relaxed">
              Si el <strong className="text-slate-900">Promedio General Anual es de 61 o más</strong>: el estudiante es <strong className="text-slate-900">promovido/a</strong> (y si tiene áreas &lt;51, se listan cuáles son). Si el promedio es <strong className="text-slate-900">menor a 61</strong>: no es promovido/a.
            </p>
            <p className="mb-2 font-semibold text-slate-800">
              Selección múltiple y atajos
            </p>
            <ul className="space-y-1">
              <li>
                <span className="font-num font-medium text-slate-900">Clic en encabezado</span>
                {' — '}Selecciona una columna completa (o las 3 haciendo clic en Valoración Cuantitativa). Use Shift/Ctrl + Clic para varias columnas.
              </li>
              <li>
                <span className="font-num font-medium text-slate-900">Arrastrar / Ctrl+V</span>
                {' — '}Seleccione varias celdas y pegue notas directamente desde Excel o Google Sheets.
              </li>
              <li>
                <span className="font-num font-medium text-slate-900">Enter / Flechas</span>
                {' — '}Desplazarse entre celdas de calificaciones.
              </li>
              <li>
                <span className="font-num font-medium text-slate-900">Ctrl + S</span>
                {' — '}Guardar la libreta actual.
              </li>
            </ul>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[#1E3A5F] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#162C49]"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
};
