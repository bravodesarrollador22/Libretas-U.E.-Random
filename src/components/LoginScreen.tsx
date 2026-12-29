import React, { useState } from 'react';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { SCHOOL_LOGO_URL } from '../data/curriculum';
import { TeacherSession } from '../types/libreta';
import { authenticateTeacher } from '../utils/auth';

interface LoginScreenProps {
  onAuthenticated: (session: TeacherSession) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onAuthenticated,
}) => {
  const [loginUser, setLoginUser] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await authenticateTeacher(loginUser, loginPassword);
      if (result.ok) {
        onAuthenticated(result.session);
      } else {
        setError(result.error);
      }
    } catch {
      setError('No se pudo verificar el inicio de sesión. Intente nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F2EF] px-4 py-8 text-slate-900">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm md:grid-cols-12">
        {/* Institutional Left Panel */}
        <aside className="flex flex-col justify-between bg-[#1E3A5F] px-7 py-8 text-white md:col-span-5 md:px-8 md:py-10">
          <div>
            <div className="mb-6 flex justify-center md:justify-start">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white p-0.5 shadow-sm ring-2 ring-white/20">
                <img
                  src={SCHOOL_LOGO_URL}
                  alt="Emblema de la Unidad Educativa"
                  className="h-full w-full scale-105 rounded-full object-cover"
                />
              </div>
            </div>
            <h1 className="font-doc text-center text-2xl font-bold leading-tight tracking-tight md:text-left sm:text-[28px]">
              Libreta Escolar Electrónica
            </h1>
            <p className="mt-2 text-center text-sm font-medium text-slate-200 md:text-left">
              Educación Secundaria Comunitaria Productiva
            </p>
          </div>

          <div className="mt-8 border-t border-white/20 pt-5 text-center text-xs leading-relaxed text-slate-200/90 md:text-left">
            <p className="font-semibold text-white">Portal de Maestras y Maestros</p>
            <p className="mt-1">
              Inicie sesión con las credenciales asignadas por Dirección para acceder a las libretas de la Unidad Educativa.
            </p>
          </div>
        </aside>

        {/* Right Form Panel */}
        <main className="flex flex-col justify-center px-6 py-8 sm:px-9 md:col-span-7 md:py-10">
          {error && (
            <div
              role="alert"
              className="mb-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="mb-2">
              <h2 className="font-doc text-2xl font-bold text-slate-900">
                Iniciar sesión
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Ingrese su usuario y contraseña docente para continuar.
              </p>
            </div>

            <div>
              <label
                htmlFor="login-username"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Usuario
              </label>
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Ej. jperez"
                className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showLoginPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Ingrese su contraseña"
                  className="w-full rounded-md border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none focus:ring-1 focus:ring-[#1E3A5F]"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  aria-label={
                    showLoginPassword
                      ? 'Ocultar contraseña'
                      : 'Mostrar contraseña'
                  }
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                >
                  {showLoginPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-md bg-[#1E3A5F] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#162C49] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Verificando...' : 'Ingresar'}</span>
            </button>
          </form>

          <p className="mt-7 border-t border-slate-100 pt-4 text-[11px] leading-relaxed text-slate-500">
            Acceso exclusivo para maestros autorizados. Las cuentas y unidades educativas son administradas por Dirección.
          </p>
        </main>
      </div>
    </div>
  );
};
