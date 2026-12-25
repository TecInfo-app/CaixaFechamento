/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  writeBatch
} from "firebase/firestore";
import { db, handleFirestoreError, OperationType } from "./firebase";
import {
  DadosManuaisDay,
  Fechamento,
  Lancamento,
  LocalDB,
  NotificacaoManual,
  PresetLancamento,
  Venda
} from "./types";

export const CONFIG_COLLECTION = "lojas_config";
export const CONFIG_DOC_ID = "default";
export const LANCAMENTOS_COLLECTION = "lancamentos";
export const VENDAS_COLLECTION = "vendas";
export const DADOS_MANUAIS_COLLECTION = "dados_manuais";
export const FECHAMENTOS_COLLECTION = "historico_fechamentos";
export const MIGRATION_COLLECTION = "db_global";
export const MIGRATION_DOC_ID = "migration_status";
export const LEGACY_LOCAL_DB_DOC_ID = "local_db";

export const LOCAL_MIGRATION_DONE_KEY = "caixa_migrated_to_collections_v1";
const MAX_BATCH_OPS = 350;
const MAX_DOC_BYTES_SAFE = 950_000;

export function sanitizeForFirestore<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export function safeDadosManuaisDocId(key: string): string {
  const cleaned = key.replace(/\//g, "_").trim();
  if (!cleaned || cleaned === "." || cleaned === "..") {
    return `dm_${Date.now()}`;
  }
  return cleaned;
}

export function safeLocalStorageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn(`Aviso: não foi possível salvar "${key}" no cache local (limite do navegador):`, err);
  }
}

function approxByteSize(obj: unknown): number {
  try {
    return new TextEncoder().encode(JSON.stringify(obj)).length;
  } catch {
    return 0;
  }
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Verifique sua configuração do Firebase: cliente offline.");
    }
    return false;
  }
}

interface PendingOp {
  type: "set" | "delete";
  collectionName: string;
  docId: string;
  data?: Record<string, unknown>;
  merge?: boolean;
}

async function commitPendingOps(ops: PendingOp[]): Promise<void> {
  if (ops.length === 0) return;

  for (let i = 0; i < ops.length; i += MAX_BATCH_OPS) {
    const chunk = ops.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    let hasWrites = false;

    for (const op of chunk) {
      const ref = doc(db, op.collectionName, op.docId);
      if (op.type === "delete") {
        batch.delete(ref);
        hasWrites = true;
      } else if (op.data) {
        const size = approxByteSize(op.data);
        if (size > MAX_DOC_BYTES_SAFE) {
          console.warn(
            `Documento ignorado por exceder limite seguro (${size} bytes): ${op.collectionName}/${op.docId}`
          );
          continue;
        }
        if (op.merge) {
          batch.set(ref, op.data, { merge: true });
        } else {
          batch.set(ref, op.data);
        }
        hasWrites = true;
      }
    }

    if (hasWrites) {
      await batch.commit();
    }
  }
}

/**
 * Diffs previous and next LocalDB snapshots and persists ONLY the changed/added/deleted
 * documents into their individual Firestore collections — never writing the monolithic
 * `db_global/local_db` document.
 */
export async function diffAndSyncLocalDB(prev: LocalDB, next: LocalDB): Promise<void> {
  const ops: PendingOp[] = [];

  // 1. Lancamentos
  const prevLancMap = new Map<string, Lancamento>();
  (prev.lancamentos || []).forEach((l) => {
    if (l && l.id !== undefined && l.id !== null) prevLancMap.set(String(l.id), l);
  });
  const nextLancMap = new Map<string, Lancamento>();
  (next.lancamentos || []).forEach((l) => {
    if (l && l.id !== undefined && l.id !== null) nextLancMap.set(String(l.id), l);
  });

  nextLancMap.forEach((item, id) => {
    const old = prevLancMap.get(id);
    if (!old || (old !== item && JSON.stringify(old) !== JSON.stringify(item))) {
      ops.push({
        type: "set",
        collectionName: LANCAMENTOS_COLLECTION,
        docId: id,
        data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
      });
    }
  });
  prevLancMap.forEach((_item, id) => {
    if (!nextLancMap.has(id)) {
      ops.push({
        type: "delete",
        collectionName: LANCAMENTOS_COLLECTION,
        docId: id
      });
    }
  });

  // 2. Vendas
  const prevVendasMap = new Map<string, Venda>();
  (prev.vendas || []).forEach((v) => {
    if (v && v.id !== undefined && v.id !== null) prevVendasMap.set(String(v.id), v);
  });
  const nextVendasMap = new Map<string, Venda>();
  (next.vendas || []).forEach((v) => {
    if (v && v.id !== undefined && v.id !== null) nextVendasMap.set(String(v.id), v);
  });

  nextVendasMap.forEach((item, id) => {
    const old = prevVendasMap.get(id);
    if (!old || (old !== item && JSON.stringify(old) !== JSON.stringify(item))) {
      ops.push({
        type: "set",
        collectionName: VENDAS_COLLECTION,
        docId: id,
        data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
      });
    }
  });
  prevVendasMap.forEach((_item, id) => {
    if (!nextVendasMap.has(id)) {
      ops.push({
        type: "delete",
        collectionName: VENDAS_COLLECTION,
        docId: id
      });
    }
  });

  // 3. Historico Fechamentos
  const prevFechMap = new Map<string, Fechamento>();
  (prev.historicoFechamentos || []).forEach((f) => {
    if (f && f.id !== undefined && f.id !== null) prevFechMap.set(String(f.id), f);
  });
  const nextFechMap = new Map<string, Fechamento>();
  (next.historicoFechamentos || []).forEach((f) => {
    if (f && f.id !== undefined && f.id !== null) nextFechMap.set(String(f.id), f);
  });

  nextFechMap.forEach((item, id) => {
    const old = prevFechMap.get(id);
    if (!old || (old !== item && JSON.stringify(old) !== JSON.stringify(item))) {
      ops.push({
        type: "set",
        collectionName: FECHAMENTOS_COLLECTION,
        docId: id,
        data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
      });
    }
  });
  prevFechMap.forEach((_item, id) => {
    if (!nextFechMap.has(id)) {
      ops.push({
        type: "delete",
        collectionName: FECHAMENTOS_COLLECTION,
        docId: id
      });
    }
  });

  // 4. Dados Manuais
  const prevDM = prev.dadosManuais || {};
  const nextDM = next.dadosManuais || {};
  const nextDMKeys = Object.keys(nextDM);
  for (const key of nextDMKeys) {
    const oldVal = prevDM[key];
    const newVal = nextDM[key];
    if (!newVal) continue;
    if (!oldVal || (oldVal !== newVal && JSON.stringify(oldVal) !== JSON.stringify(newVal))) {
      ops.push({
        type: "set",
        collectionName: DADOS_MANUAIS_COLLECTION,
        docId: safeDadosManuaisDocId(key),
        data: sanitizeForFirestore({ key, ...newVal }) as Record<string, unknown>
      });
    }
  }
  for (const key of Object.keys(prevDM)) {
    if (!nextDM[key]) {
      ops.push({
        type: "delete",
        collectionName: DADOS_MANUAIS_COLLECTION,
        docId: safeDadosManuaisDocId(key)
      });
    }
  }

  // 5. Config (lojas, operadores, presetsLancamentos, ultimaNotificacaoManual)
  const configPatch: Partial<{
    lojas: string[];
    operadores: string[];
    presetsLancamentos: PresetLancamento[];
    ultimaNotificacaoManual: NotificacaoManual;
  }> = {};
  let hasConfigChange = false;

  if (prev.lojas !== next.lojas && JSON.stringify(prev.lojas) !== JSON.stringify(next.lojas)) {
    configPatch.lojas = next.lojas || [];
    hasConfigChange = true;
  }
  if (
    prev.operadores !== next.operadores &&
    JSON.stringify(prev.operadores) !== JSON.stringify(next.operadores)
  ) {
    configPatch.operadores = next.operadores || [];
    hasConfigChange = true;
  }
  if (
    prev.presetsLancamentos !== next.presetsLancamentos &&
    JSON.stringify(prev.presetsLancamentos) !== JSON.stringify(next.presetsLancamentos)
  ) {
    configPatch.presetsLancamentos = next.presetsLancamentos || [];
    hasConfigChange = true;
  }
  if (
    next.ultimaNotificacaoManual &&
    next.ultimaNotificacaoManual.id !== prev.ultimaNotificacaoManual?.id
  ) {
    configPatch.ultimaNotificacaoManual = next.ultimaNotificacaoManual;
    hasConfigChange = true;
  }

  if (hasConfigChange) {
    ops.push({
      type: "set",
      collectionName: CONFIG_COLLECTION,
      docId: CONFIG_DOC_ID,
      data: sanitizeForFirestore(configPatch) as Record<string, unknown>,
      merge: true
    });
  }

  if (ops.length === 0) return;

  if (ops.length === 1) {
    const single = ops[0];
    const ref = doc(db, single.collectionName, single.docId);
    try {
      if (single.type === "delete") {
        await deleteDoc(ref);
      } else if (single.data) {
        const size = approxByteSize(single.data);
        if (size > MAX_DOC_BYTES_SAFE) {
          console.warn(
            `Documento ignorado por exceder limite seguro (${size} bytes): ${single.collectionName}/${single.docId}`
          );
          return;
        }
        if (single.merge) {
          await setDoc(ref, single.data, { merge: true });
        } else {
          await setDoc(ref, single.data);
        }
      }
    } catch (error) {
      logNonFatalFirestoreError(
        error,
        single.type === "delete" ? OperationType.DELETE : OperationType.WRITE,
        `${single.collectionName}/${single.docId}`
      );
      throw error;
    }
    return;
  }

  try {
    await commitPendingOps(ops);
  } catch (error) {
    logNonFatalFirestoreError(error, OperationType.WRITE, "batch_sync_collections");
    throw error;
  }
}

function logNonFatalFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string
) {
  try {
    handleFirestoreError(error, operationType, path);
  } catch {
    // Error details were already logged in structured JSON format by handleFirestoreError.
    // Callers handle offline fallback gracefully with localStorage cache.
  }
}

export interface MigrationContext {
  existingLancamentoIds: Set<string>;
  existingVendaIds: Set<string>;
  existingFechamentoIds: Set<string>;
  existingDadosManuaisKeys: Set<string>;
  hasRemoteConfig: boolean;
  deletedLancamentoIds: Set<string>;
  deletedVendaIds: Set<string>;
  deletedPresetIds: Set<string>;
  localCachedDB: LocalDB;
  defaultLojas: string[];
  defaultOperadores: string[];
}

export interface MigrationResult {
  migratedCount: number;
  skippedAlreadyDone: boolean;
}

/**
 * One-time safe migration from the legacy single-document `db_global/local_db`
 * (which hit Firestore's 1 MiB document size limit) AND any unsynced entries stuck
 * in this browser's `localStorage` into individual documents across separate collections.
 *
 * Never deletes or overwrites `db_global/local_db`.
 */
export async function migrateLegacyAndRescueLocalData(
  ctx: MigrationContext
): Promise<MigrationResult> {
  const alreadyRescuedLocal = localStorage.getItem(LOCAL_MIGRATION_DONE_KEY) === "true";

  // Check cloud migration flag
  let cloudMigrated = false;
  try {
    const statusSnap = await getDoc(doc(db, MIGRATION_COLLECTION, MIGRATION_DOC_ID));
    cloudMigrated = statusSnap.exists() && !!statusSnap.data()?.migratedToCollections;
  } catch (err) {
    console.warn("Aviso ao verificar status de migração:", err);
  }

  if (cloudMigrated && alreadyRescuedLocal) {
    return { migratedCount: 0, skippedAlreadyDone: true };
  }

  let legacyRemote: Partial<LocalDB> | null = null;
  if (!cloudMigrated) {
    try {
      const legacySnap = await getDoc(doc(db, MIGRATION_COLLECTION, LEGACY_LOCAL_DB_DOC_ID));
      if (legacySnap.exists()) {
        legacyRemote = legacySnap.data() as Partial<LocalDB>;
      }
    } catch (err) {
      console.warn("Aviso ao ler backup legado db_global/local_db para migração:", err);
    }
  }

  const ops: PendingOp[] = [];
  const cleanLojasFilter = (s: string) =>
    !["Loja Matriz", "Filial Centro", "Filial Shopping"].includes(s);
  const cleanOpsFilter = (o: string) =>
    !["Operador", "Gerente", "Operador Noite"].includes(o);

  // Merge lancamentos (legacy remote + local cache), uploading only items missing in cloud
  const lancToUpload = new Map<string, Lancamento>();
  const considerLanc = (l: Lancamento | undefined | null) => {
    if (!l || l.id === undefined || l.id === null) return;
    const id = String(l.id);
    if (ctx.deletedLancamentoIds.has(id)) return;
    if (ctx.existingLancamentoIds.has(id)) return;
    lancToUpload.set(id, l);
  };
  (legacyRemote?.lancamentos || []).forEach(considerLanc);
  (ctx.localCachedDB.lancamentos || []).forEach(considerLanc);
  lancToUpload.forEach((item, id) => {
    ops.push({
      type: "set",
      collectionName: LANCAMENTOS_COLLECTION,
      docId: id,
      data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
    });
  });

  // Merge vendas
  const vendasToUpload = new Map<string, Venda>();
  const considerVenda = (v: Venda | undefined | null) => {
    if (!v || v.id === undefined || v.id === null) return;
    const id = String(v.id);
    if (ctx.deletedVendaIds.has(id)) return;
    if (ctx.existingVendaIds.has(id)) return;
    vendasToUpload.set(id, v);
  };
  (legacyRemote?.vendas || []).forEach(considerVenda);
  (ctx.localCachedDB.vendas || []).forEach(considerVenda);
  vendasToUpload.forEach((item, id) => {
    ops.push({
      type: "set",
      collectionName: VENDAS_COLLECTION,
      docId: id,
      data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
    });
  });

  // Merge historico_fechamentos
  const fechToUpload = new Map<string, Fechamento>();
  const considerFech = (f: Fechamento | undefined | null) => {
    if (!f || f.id === undefined || f.id === null) return;
    const id = String(f.id);
    if (ctx.existingFechamentoIds.has(id)) return;
    fechToUpload.set(id, f);
  };
  (legacyRemote?.historicoFechamentos || []).forEach(considerFech);
  (ctx.localCachedDB.historicoFechamentos || []).forEach(considerFech);
  fechToUpload.forEach((item, id) => {
    ops.push({
      type: "set",
      collectionName: FECHAMENTOS_COLLECTION,
      docId: id,
      data: sanitizeForFirestore(item) as unknown as Record<string, unknown>
    });
  });

  // Merge dados_manuais
  const dmToUpload = new Map<string, DadosManuaisDay>();
  const considerDM = (record: Record<string, DadosManuaisDay> | undefined | null) => {
    if (!record) return;
    Object.entries(record).forEach(([key, val]) => {
      if (!val || ctx.existingDadosManuaisKeys.has(key)) return;
      dmToUpload.set(key, val);
    });
  };
  considerDM(legacyRemote?.dadosManuais);
  considerDM(ctx.localCachedDB.dadosManuais);
  dmToUpload.forEach((val, key) => {
    ops.push({
      type: "set",
      collectionName: DADOS_MANUAIS_COLLECTION,
      docId: safeDadosManuaisDocId(key),
      data: sanitizeForFirestore({ key, ...val }) as Record<string, unknown>
    });
  });

  // Config (only initialize if cloud doesn't have lojas_config/default yet)
  if (!ctx.hasRemoteConfig) {
    const lojasSet = new Set([
      ...(legacyRemote?.lojas || []).filter(cleanLojasFilter),
      ...(ctx.localCachedDB.lojas || []).filter(cleanLojasFilter)
    ]);
    const opsSet = new Set([
      ...(legacyRemote?.operadores || []).filter(cleanOpsFilter),
      ...(ctx.localCachedDB.operadores || []).filter(cleanOpsFilter)
    ]);
    const presetsMap = new Map<string, PresetLancamento>();
    (legacyRemote?.presetsLancamentos || []).forEach((p) => {
      if (p && p.id && !ctx.deletedPresetIds.has(String(p.id))) {
        presetsMap.set(String(p.id), p);
      }
    });
    (ctx.localCachedDB.presetsLancamentos || []).forEach((p) => {
      if (p && p.id && !ctx.deletedPresetIds.has(String(p.id)) && !presetsMap.has(String(p.id))) {
        presetsMap.set(String(p.id), p);
      }
    });

    const notifRemote = legacyRemote?.ultimaNotificacaoManual;
    const notifLocal = ctx.localCachedDB.ultimaNotificacaoManual;
    const ultimaNotificacaoManual =
      notifLocal && (!notifRemote || notifLocal.id > notifRemote.id)
        ? notifLocal
        : notifRemote;

    const configData: Record<string, unknown> = {
      lojas: lojasSet.size > 0 ? Array.from(lojasSet) : ctx.defaultLojas,
      operadores: opsSet.size > 0 ? Array.from(opsSet) : ctx.defaultOperadores,
      presetsLancamentos: Array.from(presetsMap.values())
    };
    if (ultimaNotificacaoManual) {
      configData.ultimaNotificacaoManual = sanitizeForFirestore(ultimaNotificacaoManual);
    }

    ops.push({
      type: "set",
      collectionName: CONFIG_COLLECTION,
      docId: CONFIG_DOC_ID,
      data: configData,
      merge: true
    });
  }

  if (ops.length > 0) {
    await commitPendingOps(ops);
  }

  if (!cloudMigrated) {
    await setDoc(
      doc(db, MIGRATION_COLLECTION, MIGRATION_DOC_ID),
      {
        migratedToCollections: true,
        migratedAt: Date.now(),
        version: 1,
        counts: {
          lancamentos: lancToUpload.size,
          vendas: vendasToUpload.size,
          fechamentos: fechToUpload.size,
          dadosManuais: dmToUpload.size
        }
      },
      { merge: true }
    );
  }

  safeLocalStorageSet(LOCAL_MIGRATION_DONE_KEY, "true");

  return { migratedCount: ops.length, skippedAlreadyDone: false };
}
