import React, { useEffect, useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  ExternalLink,
  LogOut,
  Trash2,
  UploadCloud,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { FIREBASE_AUTH_SETTINGS_URL } from '../firebase';
import {
  approveAccessRequest,
  CloudAccessRequestDoc,
  CloudInviteDoc,
  CloudMemberDoc,
  CloudRole,
  CloudUnauthorizedReason,
  createTeacherInvite,
  rejectAccessRequest,
  removeMemberAccess,
  revokeTeacherInvite,
  setMemberActive,
  subscribeToInvites,
  subscribeToMembers,
} from '../services/firestoreService';

export type CloudStatus =
  | 'disconnected'
  | 'checking'
  | 'connected'
  | 'unauthorized'
  | 'error';

interface CloudAccessModalProps {
  isOpen: boolean;
  schoolId: string;
  cloudStatus: CloudStatus;
  cloudEmail: string | null;
  cloudUid: string | null;
  cloudRole: CloudRole | null;
  cloudError: string | null;
  unauthorizedDomain: string | null;
  unauthorizedReason: CloudUnauthorizedReason | null;
  accessRequests: CloudAccessRequestDoc[];
  ownRequest: CloudAccessRequestDoc | null;
  localOnlyCount: number;
  busy: boolean;
  onClose: () => void;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => void;
  onResubmitRequest: () => void;
  onUploadLocalLibretas: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export const CloudAccessModal: React.FC<CloudAccessModalProps> = ({
  isOpen,
  schoolId,
  cloudStatus,
  cloudEmail,
  cloudUid,
  cloudRole,
  cloudError,
  unauthorizedDomain,
  unauthorizedReason,
  accessRequests,
  ownRequest,
  localOnlyCount,
  busy,
  onClose,
  onConnectGoogle,
  onDisconnectGoogle,
  onResubmitRequest,
  onUploadLocalLibretas,
  onNotify,
}) => {
  const [invites, setInvites] = useState<CloudInviteDoc[]>([]);
  const [members, setMembers] = useState<CloudMemberDoc[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedDomain, setCopiedDomain] = useState(false);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);
  const [requestBusyUid, setRequestBusyUid] = useState<string | null>(null);

  const isAdmin = cloudStatus === 'connected' && cloudRole === 'admin';

  useEffect(() => {
    if (!isOpen || !isAdmin) {
      setInvites([]);
      setMembers([]);
      return;
    }
    const unsubInvites = subscribeToInvites(
      schoolId,
      (list) => setInvites(list),
      () => onNotify('error', 'No se pudo cargar la lista de invitaciones.')
    );
    const unsubMembers = subscribeToMembers(
      schoolId,
      (list) => setMembers(list),
      () => onNotify('error', 'No se pudo cargar la lista de docentes autorizados.')
    );
    return () => {
      unsubInvites();
      unsubMembers();
    };
  }, [isOpen, isAdmin, schoolId, onNotify]);

  if (!isOpen) return null;

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUid) return;
    setSubmitting(true);
    try {
      await createTeacherInvite(schoolId, newEmail, newName, cloudUid);
      setNewEmail('');
      setNewName('');
      onNotify(
        'success',
        'Correo autorizado. El docente podrá acceder al conectar esa cuenta de Google.'
      );
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error
          ? err.message
          : 'No se pudo autorizar el correo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    try {
      await revokeTeacherInvite(schoolId, inviteId);
      onNotify('info', 'Invitación revocada.');
    } catch {
      onNotify('error', 'No se pudo revocar la invitación.');
    }
  };

  const handleToggleMember = async (member: CloudMemberDoc) => {
    if (member.uid === cloudUid) return;
    try {
      await setMemberActive(schoolId, member.uid, !member.active);
      onNotify(
        'info',
        member.active ? 'Acceso suspendido.' : 'Acceso reactivado.'
      );
    } catch {
      onNotify('error', 'No se pudo actualizar el acceso del docente.');
    }
  };

  const handleRemoveMember = async (member: CloudMemberDoc) => {
    if (member.uid === cloudUid) return;
    try {
      await removeMemberAccess(schoolId, member.uid);
      setConfirmRemoveUid(null);
      onNotify('info', `Acceso eliminado para ${member.email}.`);
    } catch {
      onNotify('error', 'No se pudo quitar el acceso del docente.');
    }
  };

  const handleApproveRequest = async (req: CloudAccessRequestDoc) => {
    if (!cloudUid) return;
    setRequestBusyUid(req.uid);
    try {
      await approveAccessRequest(schoolId, req, cloudUid);
      onNotify(
        'success',
        `Solicitud aceptada. ${req.email} ya tiene acceso compartido a las libretas.`
      );
    } catch {
      onNotify('error', 'No se pudo aceptar la solicitud.');
    } finally {
      setRequestBusyUid(null);
    }
  };

  const handleRejectRequest = async (req: CloudAccessRequestDoc) => {
    if (!cloudUid) return;
    setRequestBusyUid(req.uid);
    try {
      await rejectAccessRequest(schoolId, req.uid, cloudUid);
      onNotify('info', `Solicitud rechazada para ${req.email}.`);
    } catch {
      onNotify('error', 'No se pudo rechazar la solicitud.');
    } finally {
      setRequestBusyUid(null);
    }
  };

  const pendingRequests = accessRequests.filter((r) => r.status === 'pending');

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2
              id="cloud-modal-title"
              className="text-base font-semibold text-slate-900"
            >
              Sincronización en la nube
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Guarda y actualiza las libretas en tiempo real entre dispositivos y docentes autorizados
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar sincronización en la nube"
            className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Connection Status Block */}
          <section className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {cloudStatus === 'connected' ? (
                  <Cloud className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
                ) : (
                  <CloudOff className="mt-0.5 h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {cloudStatus === 'connected'
                      ? 'Conectado y sincronizando'
                      : cloudStatus === 'checking'
                      ? 'Verificando acceso en la nube...'
                      : cloudStatus === 'unauthorized'
                      ? ownRequest?.status === 'pending'
                        ? 'Solicitud enviada a Dirección'
                        : ownRequest?.status === 'rejected'
                        ? 'Solicitud rechazada'
                        : 'Esperando autorización'
                      : cloudStatus === 'error'
                      ? 'No se pudo conectar'
                      : 'Nube desconectada'}
                  </p>
                  {cloudEmail ? (
                    <p className="mt-0.5 text-xs text-slate-600">
                      Cuenta Google: <strong className="font-medium text-slate-900">{cloudEmail}</strong>
                      {cloudRole ? ` · ${cloudRole === 'admin' ? 'Administrador' : 'Docente autorizado'}` : ''}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-slate-600">
                      Mientras no conecte su cuenta de Google, los cambios se guardan solo en este navegador.
                    </p>
                  )}
                  {cloudStatus === 'unauthorized' && (
                    <p className="mt-1.5 text-xs text-amber-800">
                      {unauthorizedReason === 'missing-email' ? (
                        <>
                          Google no compartió el correo electrónico de esta sesión. Pulsa <strong>Cambiar cuenta</strong> y vuelve a elegir tu correo de Google.
                        </>
                      ) : unauthorizedReason === 'unverified-email' ? (
                        <>
                          El correo <strong>{cloudEmail}</strong> no figura como verificado en Google. Inicia sesión con una cuenta Gmail verificada.
                        </>
                      ) : unauthorizedReason === 'inactive' ? (
                        <>
                          El acceso de <strong>{cloudEmail}</strong> fue suspendido temporalmente por Dirección.
                        </>
                      ) : ownRequest?.status === 'pending' ? (
                        <>
                          Ya enviamos tu solicitud a la cuenta administradora (<strong>sec.jhon26@gmail.com</strong>). Apenas la acepte, esta pantalla se conectará automáticamente.
                        </>
                      ) : ownRequest?.status === 'rejected' ? (
                        <>
                          Dirección rechazó la solicitud de <strong>{cloudEmail}</strong>. Puedes volver a enviarla o cambiar de cuenta de Google.
                        </>
                      ) : (
                        <>
                          Enviando solicitud de acceso a Dirección para <strong>{cloudEmail || 'esta cuenta'}</strong>...
                        </>
                      )}
                    </p>
                  )}
                  {cloudError && !unauthorizedDomain && (
                    <p className="mt-1.5 text-xs text-red-700">{cloudError}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {cloudStatus === 'disconnected' || cloudStatus === 'error' ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onConnectGoogle}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#162C49] disabled:opacity-60"
                  >
                    <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {busy
                        ? 'Conectando...'
                        : unauthorizedDomain
                        ? 'Reintentar conexión'
                        : 'Conectar con Google'}
                    </span>
                  </button>
                ) : (
                  <>
                    {cloudStatus === 'unauthorized' &&
                      ownRequest?.status === 'rejected' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={onResubmitRequest}
                          className="inline-flex items-center gap-1.5 rounded-md bg-amber-800 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-900 disabled:opacity-60"
                        >
                          <span>Volver a solicitar</span>
                        </button>
                      )}
                    {cloudStatus === 'unauthorized' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={onConnectGoogle}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#162C49] disabled:opacity-60"
                      >
                        <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cambiar cuenta</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onDisconnectGoogle}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Desconectar</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {unauthorizedDomain && (
              <div className="mt-4 space-y-3 rounded-md border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950">
                <p className="font-semibold">
                  Autoriza este dominio una sola vez para activar la nube
                </p>
                <ol className="list-decimal space-y-1.5 pl-4 leading-relaxed">
                  <li>
                    Copia el nombre de este dominio:
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <code className="rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-[11px] text-slate-900">
                        {unauthorizedDomain}
                      </code>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(unauthorizedDomain);
                            setCopiedDomain(true);
                            window.setTimeout(() => setCopiedDomain(false), 2000);
                          } catch {
                            onNotify('info', `Copie manualmente: ${unauthorizedDomain}`);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded border border-amber-400 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-950 hover:bg-amber-100"
                      >
                        {copiedDomain ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-700" aria-hidden="true" />
                            <span>Copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Copiar dominio</span>
                          </>
                        )}
                      </button>
                    </div>
                  </li>
                  <li>
                    Abre Firebase en la pestaña <strong>Settings → Authorized domains</strong>, pulsa <strong>Add domain</strong> y pégalo:
                    <div className="mt-1.5">
                      <a
                        href={FIREBASE_AUTH_SETTINGS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-amber-900 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-amber-800"
                      >
                        <span>Abrir Firebase Console</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                  <li>
                    Guarda el dominio en Firebase, vuelve aquí y pulsa <strong>Reintentar conexión</strong>.
                  </li>
                </ol>
              </div>
            )}

            {cloudStatus === 'connected' && localOnlyCount > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
                <p className="text-xs text-slate-700">
                  Se detectaron <strong>{localOnlyCount}</strong> libreta{localOnlyCount === 1 ? '' : 's'} guardada{localOnlyCount === 1 ? '' : 's'} solo en este navegador.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onUploadLocalLibretas}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1E3A5F] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#162C49] disabled:opacity-60"
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{busy ? 'Subiendo...' : 'Subir a la nube'}</span>
                </button>
              </div>
            )}
          </section>

          {/* Admin: Review pending requests, authorize teachers, manage members */}
          {isAdmin && (
            <>
              {/* Pending Access Requests */}
              <section className="space-y-2 border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold text-slate-900">
                  Solicitudes de acceso pendientes ({pendingRequests.length})
                </h3>
                {pendingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No hay solicitudes pendientes. Cuando otra cuenta de Google intente conectarse, aparecerá aquí para que la aceptes o rechaces.
                  </p>
                ) : (
                  <ul className="divide-y divide-amber-200 rounded-md border border-amber-300 bg-amber-50/60">
                    {pendingRequests.map((req) => {
                      const isWorking = requestBusyUid === req.uid;
                      return (
                        <li
                          key={req.uid}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {req.fullName}
                            </p>
                            <p className="truncate text-slate-600">{req.email}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleApproveRequest(req)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Aceptar</span>
                            </button>
                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => handleRejectRequest(req)}
                              className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-60"
                            >
                              Rechazar
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <section className="space-y-3 border-t border-slate-200 pt-4">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <UserPlus className="h-4 w-4 text-[#1E3A5F]" aria-hidden="true" />
                    <span>Autorizar otro docente por correo</span>
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    También puedes autorizar un correo Google por adelantado para que entre directo sin esperar aprobación.
                  </p>
                </div>

                <form
                  onSubmit={handleAddInvite}
                  className="grid grid-cols-1 gap-2.5 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej. LIC. GUILMER VALENCIA MONTES"
                    aria-label="Nombre completo del docente"
                    className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 uppercase placeholder:normal-case placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none sm:col-span-5"
                  />
                  <input
                    type="email"
                    required
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="correo@gmail.com"
                    aria-label="Correo Google del docente"
                    className="rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A5F] focus:outline-none sm:col-span-5"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-md bg-[#1E3A5F] px-3 py-2 text-xs font-medium text-white hover:bg-[#162C49] disabled:opacity-60 sm:col-span-2"
                  >
                    {submitting ? '...' : 'Autorizar'}
                  </button>
                </form>
              </section>

              {/* Members list */}
              <section className="space-y-2 border-t border-slate-200 pt-4">
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <UserCheck className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  <span>Cuentas con acceso ({members.length})</span>
                </h3>
                {members.length === 0 ? (
                  <p className="text-xs text-slate-500">Sin cuentas registradas.</p>
                ) : (
                  <ul className="divide-y divide-slate-200 rounded-md border border-slate-200">
                    {members.map((mem) => {
                      const confirming = confirmRemoveUid === mem.uid;
                      return (
                        <li
                          key={mem.uid}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">
                              {mem.fullName}
                            </p>
                            <p className="truncate text-slate-500">
                              {mem.email} · {mem.role === 'admin' ? 'Administrador' : 'Docente'}
                              {!mem.active ? ' · Suspendido' : ''}
                            </p>
                          </div>
                          {mem.uid !== cloudUid ? (
                            confirming ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMember(mem)}
                                  className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                                >
                                  Confirmar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveUid(null)}
                                  className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleToggleMember(mem)}
                                  className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                                    mem.active
                                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                      : 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                  }`}
                                >
                                  {mem.active ? 'Suspender' : 'Reactivar'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRemoveUid(mem.uid)}
                                  className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                  <span>Quitar acceso</span>
                                </button>
                              </div>
                            )
                          ) : (
                            <span className="text-[11px] font-medium text-emerald-700">
                              Cuenta actual
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* Invites list */}
              {invites.length > 0 && (
                <section className="space-y-2 border-t border-slate-200 pt-4">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Invitaciones enviadas ({invites.length})
                  </h3>
                  <ul className="divide-y divide-slate-200 rounded-md border border-slate-200">
                    {invites.map((inv) => (
                      <li
                        key={inv.inviteId}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {inv.fullName}
                          </p>
                          <p className="truncate text-slate-500">
                            {inv.email} ·{' '}
                            {inv.status === 'accepted'
                              ? 'Aceptada'
                              : inv.status === 'revoked'
                              ? 'Revocada'
                              : 'Pendiente'}
                          </p>
                        </div>
                        {inv.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => handleRevokeInvite(inv.inviteId)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Revocar</span>
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200/70"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
