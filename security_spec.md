# Especificación de Seguridad — Libreta Escolar Electrónica

## 1. Invariantes de Datos (Master Source of Truth: `/schools/{schoolId}`)
1. Una `libreta` solo puede existir bajo una Unidad Educativa válida (`/schools/{schoolId}`) que exista en Firestore.
2. Ningún usuario no autenticado o con correo Google no verificado (`email_verified != true`) puede leer ni escribir ningún documento.
3. Solo el administrador verificado (`sec.jhon26@gmail.com` o doc en `/admins/{uid}`) puede crear/editar la Unidad Educativa, autorizar nuevos correos docentes (`/invites`), revocar accesos o crear administradores.
4. Ningún usuario puede auto-asignarse `role: 'admin'` ni crear su propio documento en `/schools/{schoolId}/members/{uid}` sin una invitación `pending` cuyo `email` coincida con su correo Google verificado, transicionada atómicamente (`getAfter`) a `accepted` en el mismo lote.
5. Los docentes miembros activos (`/schools/{schoolId}/members/{uid}` con `active == true`) comparten lectura, creación, actualización y eliminación de las libretas de **su** Unidad Educativa.
6. Los campos `email` (PII) en `/members` y `/invites` solo son legibles por el administrador o por el propio usuario propietario del correo verificado.
7. Todas las marcas de tiempo `createdAt` / `updatedAt` se validan estrictamente contra `request.time`.
8. Los campos inmutables (`schoolId`, `ownerUid`, `createdAt`, `createdByUid`) jamás cambian en actualizaciones.
9. Ningún documento acepta campos fantasma (`hasAll` + `hasOnly` en `create`, `affectedKeys().hasOnly(...)` en `update`).
10. Los IDs de ruta y documento cumplen `^[a-zA-Z0-9_\-]+$` y `size() <= 128`.
11. El mapa `grades` de cada libreta acepta únicamente las 16 áreas curriculares conocidas (`size() <= 16`).

## 2. "Dirty Dozen" — 12 Cargas Maliciosas que deben ser RECHAZADAS (`PERMISSION_DENIED`)
1. **Unauthenticated read/write**: Crear o listar `/schools/ue-30711139-random/libretas` sin `request.auth`.
2. **Unverified admin spoof**: Escribir `/schools/ue-30711139-random` con `email: 'sec.jhon26@gmail.com'` pero `email_verified: false`.
3. **Self-assigned admin role**: Crear `/schools/ue-30711139-random/members/{attackerUid}` con `role: 'admin'` desde cuenta normal.
4. **Member creation without atomic invite**: Crear `/schools/ue-30711139-random/members/{uid}` con `role: 'teacher'` sin actualizar una invitación `pending` a `accepted` en el mismo batch.
5. **Shadow field on libreta create**: Crear libreta incluyendo campo extra `isAdminApproved: true`.
6. **Shadow field on libreta update**: Actualizar libreta modificando `ownerUid` o agregando `extraFlag: true`.
7. **Forged timestamp**: Crear o actualizar libreta enviando `updatedAt: "2020-01-01T00:00:00Z"` en lugar de `serverTimestamp()`.
8. **ID poisoning**: Crear libreta con `libretaId` de 200 caracteres o con caracteres `../$#`.
9. **Value poisoning (oversized string / invalid range)**: Actualizar `informePromocion` con string de 5000 caracteres o `promedioGeneral: 150`.
10. **Arbitrary grades map injection**: Guardar libreta con clave desconocida `grades.injectedArea: { t1: 100, t2: 100, t3: 100 }`.
11. **PII cross-user read**: Usuario docente no-admin intenta leer (`get` o `list`) el documento `/members/{otherUid}` o `/invites/{otherInvite}` con otro correo.
12. **Terminal state mutation on invite**: Intentar cambiar una invitación con `status: 'revoked'` o `'accepted'` nuevamente a `'pending'` siendo docente no-admin.
