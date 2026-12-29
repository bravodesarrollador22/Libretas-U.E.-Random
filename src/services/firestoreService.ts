import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  db,
  DEFAULT_SCHOOL_ID,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import { LibretaRecord, SchoolInfo } from '../types/libreta';
import {
  clampString,
  FIELD_LIMITS,
  isAdminEmail,
  sanitizeLibretaDataForCloud,
  sanitizeSchoolForCloud,
  toSafeDocId,
  validateCloudEmail,
} from '../utils/cloudValidation';

export type CloudRole = 'admin' | 'teacher';

export type CloudUnauthorizedReason =
  | 'missing-email'
  | 'unverified-email'
  | 'not-invited'
  | 'inactive';

export interface CloudMembershipResult {
  authorized: boolean;
  role: CloudRole | null;
  schoolId: string;
  email: string | null;
  reason?: CloudUnauthorizedReason;
}

export interface ResolvedIdentity {
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
}

export async function resolveFirebaseUserIdentity(
  user: User
): Promise<ResolvedIdentity> {
  let tokenEmail: string | null = null;
  let tokenEmailVerified = false;
  let tokenName: string | null = null;

  try {
    const needsRefresh = !user.email || !user.emailVerified;
    const tokenResult = await user.getIdTokenResult(needsRefresh);
    if (typeof tokenResult.claims.email === 'string') {
      tokenEmail = tokenResult.claims.email;
    }
    if (tokenResult.claims.email_verified === true) {
      tokenEmailVerified = true;
    }
    if (typeof tokenResult.claims.name === 'string') {
      tokenName = tokenResult.claims.name;
    }
  } catch {
    // Fall back to user and providerData fields
  }

  const providerWithEmail = user.providerData?.find(
    (p) => typeof p.email === 'string' && p.email.trim() !== ''
  );
  const rawEmail =
    tokenEmail || user.email || providerWithEmail?.email || null;
  const normalizedEmail = rawEmail ? rawEmail.trim().toLowerCase() : null;
  const emailVerified = tokenEmailVerified || user.emailVerified === true;
  const displayName = user.displayName || tokenName || normalizedEmail || null;

  return {
    email: normalizedEmail,
    emailVerified,
    displayName,
  };
}

export interface CloudInviteDoc {
  inviteId: string;
  schoolId: string;
  email: string;
  fullName: string;
  role: 'teacher';
  status: 'pending' | 'accepted' | 'revoked';
  createdByUid: string;
  acceptedByUid?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CloudMemberDoc {
  uid: string;
  schoolId: string;
  email: string;
  fullName: string;
  role: CloudRole;
  active: boolean;
  updatedAt: string;
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

export async function ensureCloudMembership(
  user: User,
  defaultSchool: SchoolInfo,
  displayTeacherName: string
): Promise<CloudMembershipResult> {
  const identity = await resolveFirebaseUserIdentity(user);
  const email = identity.email;

  if (!email) {
    return {
      authorized: false,
      role: null,
      schoolId: DEFAULT_SCHOOL_ID,
      email: null,
      reason: 'missing-email',
    };
  }

  if (!identity.emailVerified) {
    return {
      authorized: false,
      role: null,
      schoolId: DEFAULT_SCHOOL_ID,
      email,
      reason: 'unverified-email',
    };
  }

  const schoolId = DEFAULT_SCHOOL_ID;
  const schoolPath = `schools/${schoolId}`;
  const memberPath = `${schoolPath}/members/${user.uid}`;
  const safeName =
    clampString(
      (displayTeacherName || identity.displayName || email).toUpperCase(),
      FIELD_LIMITS.fullName
    ) || 'DOCENTE';

  if (isAdminEmail(email)) {
    const schoolRef = doc(db, 'schools', schoolId);
    try {
      const schoolSnap = await getDoc(schoolRef);
      if (!schoolSnap.exists()) {
        const cleanSchool = sanitizeSchoolForCloud(defaultSchool);
        await setDoc(schoolRef, {
          schoolId,
          ownerUid: user.uid,
          unidadEducativa: cleanSchool.unidadEducativa,
          distritoEducativo: cleanSchool.distritoEducativo,
          turno: cleanSchool.turno,
          departamento: cleanSchool.departamento,
          dependencia: cleanSchool.dependencia,
          gestion: cleanSchool.gestion,
          nombreDirector: cleanSchool.nombreDirector,
          actualizadoPor: safeName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, schoolPath);
    }

    const memberRef = doc(db, 'schools', schoolId, 'members', user.uid);
    try {
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        await setDoc(memberRef, {
          uid: user.uid,
          schoolId,
          email,
          fullName: safeName,
          role: 'admin',
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, memberPath);
    }

    return { authorized: true, role: 'admin', schoolId, email };
  }

  // Non-admin verified Google user: check existing membership first
  const memberRef = doc(db, 'schools', schoolId, 'members', user.uid);
  try {
    const memberSnap = await getDoc(memberRef);
    if (memberSnap.exists()) {
      const data = memberSnap.data();
      if (data.active === true) {
        return {
          authorized: true,
          role: data.role === 'admin' ? 'admin' : 'teacher',
          schoolId,
          email,
        };
      }
      return {
        authorized: false,
        role: null,
        schoolId,
        email,
        reason: 'inactive',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, memberPath);
  }

  // Look for a pending invite matching this verified email and redeem atomically
  const invitesPath = `${schoolPath}/invites`;
  try {
    const invitesQuery = query(
      collection(db, 'schools', schoolId, 'invites'),
      where('email', '==', email),
      limit(10)
    );
    const snap = await getDocs(invitesQuery);
    const pendingDoc = snap.docs.find((d) => d.data().status === 'pending');
    if (pendingDoc) {
      const inviteDoc = pendingDoc;
      const inviteData = inviteDoc.data();
      const inviteName =
        typeof inviteData.fullName === 'string' && inviteData.fullName.trim()
          ? clampString(inviteData.fullName.toUpperCase(), FIELD_LIMITS.fullName)
          : safeName;

      const batch = writeBatch(db);
      batch.update(doc(db, 'schools', schoolId, 'invites', inviteDoc.id), {
        status: 'accepted',
        acceptedByUid: user.uid,
        updatedAt: serverTimestamp(),
      });
      batch.set(memberRef, {
        uid: user.uid,
        schoolId,
        email,
        fullName: inviteName,
        role: 'teacher',
        active: true,
        joinedViaInviteId: inviteDoc.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return { authorized: true, role: 'teacher', schoolId, email };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, invitesPath);
  }

  return {
    authorized: false,
    role: null,
    schoolId,
    email,
    reason: 'not-invited',
  };
}

export function subscribeToSchool(
  schoolId: string,
  onData: (school: SchoolInfo | null) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `schools/${schoolId}`;
  return onSnapshot(
    doc(db, 'schools', schoolId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        unidadEducativa:
          typeof d.unidadEducativa === 'string' ? d.unidadEducativa : '',
        distritoEducativo:
          typeof d.distritoEducativo === 'string' ? d.distritoEducativo : '',
        turno: typeof d.turno === 'string' ? d.turno : '',
        departamento: typeof d.departamento === 'string' ? d.departamento : '',
        dependencia: typeof d.dependencia === 'string' ? d.dependencia : '',
        gestion: typeof d.gestion === 'string' ? d.gestion : '2026',
        nombreMaestro: '',
        nombreDirector:
          typeof d.nombreDirector === 'string' ? d.nombreDirector : '',
      });
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Error surfaced via onError callback without crashing React effect
      }
    }
  );
}

export function subscribeToLibretas(
  schoolId: string,
  onData: (records: LibretaRecord[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `schools/${schoolId}/libretas`;
  const q = query(
    collection(db, 'schools', schoolId, 'libretas'),
    orderBy('updatedAt', 'desc'),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const records: LibretaRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: typeof d.id === 'string' ? d.id : docSnap.id,
          school: d.school as SchoolInfo,
          student: d.student as LibretaRecord['student'],
          grades: (d.grades ?? {}) as LibretaRecord['grades'],
          informePromocion:
            typeof d.informePromocion === 'string' ? d.informePromocion : '',
          informePersonalizado: Boolean(d.informePersonalizado),
          promedioGeneral:
            typeof d.promedioGeneral === 'number' ? d.promedioGeneral : 0,
          updatedAt: timestampToIso(d.updatedAt),
          creadoPor: typeof d.creadoPor === 'string' ? d.creadoPor : undefined,
          actualizadoPor:
            typeof d.actualizadoPor === 'string' ? d.actualizadoPor : undefined,
        };
      });
      onData(records);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error surfaced via onError callback
      }
    }
  );
}

export async function saveLibretaToCloud(
  schoolId: string,
  record: LibretaRecord,
  user: User,
  actorName: string
): Promise<string> {
  const clean = sanitizeLibretaDataForCloud(record, actorName);
  const path = `schools/${schoolId}/libretas/${clean.id}`;
  const ref = doc(db, 'schools', schoolId, 'libretas', clean.id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        school: clean.school,
        student: clean.student,
        grades: clean.grades,
        informePromocion: clean.informePromocion,
        informePersonalizado: clean.informePersonalizado,
        promedioGeneral: clean.promedioGeneral,
        actualizadoPor: clean.actualizadoPor,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: clean.id,
        schoolId,
        ownerUid: user.uid,
        school: clean.school,
        student: clean.student,
        grades: clean.grades,
        informePromocion: clean.informePromocion,
        informePersonalizado: clean.informePersonalizado,
        promedioGeneral: clean.promedioGeneral,
        creadoPor: clean.creadoPor,
        actualizadoPor: clean.actualizadoPor,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return clean.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteLibretaFromCloud(
  schoolId: string,
  libretaId: string
): Promise<void> {
  const safeId = toSafeDocId(libretaId, 'lib');
  const path = `schools/${schoolId}/libretas/${safeId}`;
  try {
    await deleteDoc(doc(db, 'schools', schoolId, 'libretas', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateSchoolInCloud(
  schoolId: string,
  school: SchoolInfo,
  actorName: string
): Promise<void> {
  const path = `schools/${schoolId}`;
  const clean = sanitizeSchoolForCloud(school);
  const safeActor =
    clampString(actorName.toUpperCase(), FIELD_LIMITS.actualizadoPor) || 'ADMIN';
  try {
    await updateDoc(doc(db, 'schools', schoolId), {
      unidadEducativa: clean.unidadEducativa,
      distritoEducativo: clean.distritoEducativo,
      turno: clean.turno,
      departamento: clean.departamento,
      dependencia: clean.dependencia,
      gestion: clean.gestion,
      nombreDirector: clean.nombreDirector,
      actualizadoPor: safeActor,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function uploadLocalLibretasBatch(
  schoolId: string,
  records: LibretaRecord[],
  user: User,
  actorName: string
): Promise<number> {
  if (records.length === 0) return 0;
  const limited = records.slice(0, 50);
  const path = `schools/${schoolId}/libretas`;
  let uploaded = 0;

  try {
    const chunkSize = 25;
    for (let i = 0; i < limited.length; i += chunkSize) {
      const chunk = limited.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const rec of chunk) {
        const clean = sanitizeLibretaDataForCloud(rec, actorName);
        const ref = doc(db, 'schools', schoolId, 'libretas', clean.id);
        batch.set(ref, {
          id: clean.id,
          schoolId,
          ownerUid: user.uid,
          school: clean.school,
          student: clean.student,
          grades: clean.grades,
          informePromocion: clean.informePromocion,
          informePersonalizado: clean.informePersonalizado,
          promedioGeneral: clean.promedioGeneral,
          creadoPor: clean.creadoPor,
          actualizadoPor: clean.actualizadoPor,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        uploaded += 1;
      }
      await batch.commit();
    }
    return uploaded;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToInvites(
  schoolId: string,
  onData: (invites: CloudInviteDoc[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `schools/${schoolId}/invites`;
  const q = query(
    collection(db, 'schools', schoolId, 'invites'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudInviteDoc[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          inviteId: typeof d.inviteId === 'string' ? d.inviteId : dSnap.id,
          schoolId,
          email: typeof d.email === 'string' ? d.email : '',
          fullName: typeof d.fullName === 'string' ? d.fullName : '',
          role: 'teacher',
          status:
            d.status === 'accepted' || d.status === 'revoked'
              ? d.status
              : 'pending',
          createdByUid:
            typeof d.createdByUid === 'string' ? d.createdByUid : '',
          acceptedByUid:
            typeof d.acceptedByUid === 'string' ? d.acceptedByUid : undefined,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error surfaced via callback
      }
    }
  );
}

export function subscribeToMembers(
  schoolId: string,
  onData: (members: CloudMemberDoc[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `schools/${schoolId}/members`;
  const q = query(
    collection(db, 'schools', schoolId, 'members'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: CloudMemberDoc[] = snap.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          uid: typeof d.uid === 'string' ? d.uid : dSnap.id,
          schoolId,
          email: typeof d.email === 'string' ? d.email : '',
          fullName: typeof d.fullName === 'string' ? d.fullName : '',
          role: d.role === 'admin' ? 'admin' : 'teacher',
          active: d.active === true,
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(items);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error surfaced via callback
      }
    }
  );
}

export async function createTeacherInvite(
  schoolId: string,
  rawEmail: string,
  rawFullName: string,
  adminUid: string
): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  if (!validateCloudEmail(email)) {
    throw new Error('Ingrese un correo electrónico válido de Google.');
  }
  const fullName = clampString(rawFullName.toUpperCase(), FIELD_LIMITS.fullName);
  if (fullName.length < 2) {
    throw new Error('Ingrese el nombre completo del docente.');
  }

  const inviteId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `schools/${schoolId}/invites/${inviteId}`;
  try {
    await setDoc(doc(db, 'schools', schoolId, 'invites', inviteId), {
      inviteId,
      schoolId,
      email,
      fullName,
      role: 'teacher',
      status: 'pending',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeTeacherInvite(
  schoolId: string,
  inviteId: string
): Promise<void> {
  const safeId = toSafeDocId(inviteId, 'inv');
  const path = `schools/${schoolId}/invites/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'invites', safeId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setMemberActive(
  schoolId: string,
  memberUid: string,
  active: boolean
): Promise<void> {
  const safeId = toSafeDocId(memberUid, 'mem');
  const path = `schools/${schoolId}/members/${safeId}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'members', safeId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeMemberAccess(
  schoolId: string,
  memberUid: string
): Promise<void> {
  const safeId = toSafeDocId(memberUid, 'mem');
  const path = `schools/${schoolId}/members/${safeId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'schools', schoolId, 'members', safeId));
    batch.delete(doc(db, 'schools', schoolId, 'access_requests', safeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CloudAccessRequestDoc {
  uid: string;
  schoolId: string;
  email: string;
  fullName: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedByUid?: string;
  createdAt: string;
  updatedAt: string;
}

function mapAccessRequestDoc(
  schoolId: string,
  docId: string,
  d: Record<string, unknown>
): CloudAccessRequestDoc {
  return {
    uid: typeof d.uid === 'string' ? d.uid : docId,
    schoolId,
    email: typeof d.email === 'string' ? d.email : '',
    fullName: typeof d.fullName === 'string' ? d.fullName : '',
    status:
      d.status === 'approved' || d.status === 'rejected'
        ? d.status
        : 'pending',
    reviewedByUid:
      typeof d.reviewedByUid === 'string' ? d.reviewedByUid : undefined,
    createdAt: timestampToIso(d.createdAt),
    updatedAt: timestampToIso(d.updatedAt),
  };
}

export async function submitOrGetAccessRequest(
  schoolId: string,
  user: User,
  email: string,
  displayFullName: string
): Promise<CloudAccessRequestDoc> {
  const safeUid = toSafeDocId(user.uid, 'req');
  const safeEmail = email.trim().toLowerCase();
  const safeName =
    clampString(
      (displayFullName || safeEmail).toUpperCase(),
      FIELD_LIMITS.fullName
    ) || 'DOCENTE';
  const path = `schools/${schoolId}/access_requests/${safeUid}`;
  const ref = doc(db, 'schools', schoolId, 'access_requests', safeUid);

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return mapAccessRequestDoc(
        schoolId,
        snap.id,
        snap.data() as Record<string, unknown>
      );
    }
    await setDoc(ref, {
      uid: safeUid,
      schoolId,
      email: safeEmail,
      fullName: safeName,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = new Date().toISOString();
    return {
      uid: safeUid,
      schoolId,
      email: safeEmail,
      fullName: safeName,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resubmitAccessRequest(
  schoolId: string,
  user: User,
  displayFullName: string
): Promise<void> {
  const safeUid = toSafeDocId(user.uid, 'req');
  const safeName =
    clampString(
      (displayFullName || user.email || 'DOCENTE').toUpperCase(),
      FIELD_LIMITS.fullName
    ) || 'DOCENTE';
  const path = `schools/${schoolId}/access_requests/${safeUid}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'access_requests', safeUid), {
      status: 'pending',
      fullName: safeName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToOwnAccessRequest(
  schoolId: string,
  uid: string,
  onData: (req: CloudAccessRequestDoc | null) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const safeUid = toSafeDocId(uid, 'req');
  const path = `schools/${schoolId}/access_requests/${safeUid}`;
  return onSnapshot(
    doc(db, 'schools', schoolId, 'access_requests', safeUid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(
        mapAccessRequestDoc(
          schoolId,
          snap.id,
          snap.data() as Record<string, unknown>
        )
      );
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Surfaced via callback
      }
    }
  );
}

export function subscribeToAccessRequests(
  schoolId: string,
  onData: (requests: CloudAccessRequestDoc[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `schools/${schoolId}/access_requests`;
  const q = query(
    collection(db, 'schools', schoolId, 'access_requests'),
    orderBy('updatedAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((dSnap) =>
        mapAccessRequestDoc(
          schoolId,
          dSnap.id,
          dSnap.data() as Record<string, unknown>
        )
      );
      onData(list);
    },
    (error) => {
      onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Surfaced via callback
      }
    }
  );
}

export async function approveAccessRequest(
  schoolId: string,
  req: CloudAccessRequestDoc,
  adminUid: string
): Promise<void> {
  const safeUid = toSafeDocId(req.uid, 'req');
  const reqRef = doc(db, 'schools', schoolId, 'access_requests', safeUid);
  const memberRef = doc(db, 'schools', schoolId, 'members', safeUid);
  const path = `schools/${schoolId}/access_requests/${safeUid}`;
  const safeName =
    clampString(req.fullName.toUpperCase(), FIELD_LIMITS.fullName) || 'DOCENTE';

  try {
    const memberSnap = await getDoc(memberRef);
    const batch = writeBatch(db);
    batch.update(reqRef, {
      status: 'approved',
      reviewedByUid: adminUid,
      fullName: safeName,
      updatedAt: serverTimestamp(),
    });
    if (memberSnap.exists()) {
      batch.update(memberRef, {
        fullName: safeName,
        role: 'teacher',
        active: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(memberRef, {
        uid: safeUid,
        schoolId,
        email: req.email.trim().toLowerCase(),
        fullName: safeName,
        role: 'teacher',
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectAccessRequest(
  schoolId: string,
  requestUid: string,
  adminUid: string
): Promise<void> {
  const safeUid = toSafeDocId(requestUid, 'req');
  const path = `schools/${schoolId}/access_requests/${safeUid}`;
  try {
    await updateDoc(doc(db, 'schools', schoolId, 'access_requests', safeUid), {
      status: 'rejected',
      reviewedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
