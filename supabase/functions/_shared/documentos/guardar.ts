// Guarda no cadastro do contato o documento que o leitor conferiu.
// - Vira sempre um PDF, com a página de pé (giro aplicado na página, sem reprocessar a imagem).
// - Documento de frente e verso: o lado que faltava é juntado ao mesmo PDF quando chega.
// - Tipo único já guardado: a nova foto vira nova versão; de outra pessoa (ex.: certidão de gêmeos), junta as duas.
// - "A conferir" quando está cortado, quando junta documentos de pessoas diferentes ou quando a org pede revisão de tudo.
// Nunca lança: o resultado diz o que aconteceu.
import { degrees, PDFDocument } from "npm:pdf-lib@1.17.1";
import { type DocReading, OTHER, verdict } from "./leitor.ts";

export interface StoreDocType {
  id: string;
  code: string;
  name: string;
  cardinality: "single" | "multiple";
  hasTwoSides: boolean;
}

export interface CurrentDoc {
  id: string;
  isIncomplete: boolean;
  reading: Partial<DocReading> | null;
  bucket: string;
  storagePath: string;
  mimeType: string | null;
  createdAt?: string | null;
}

export interface StoreOptions {
  /** Códigos de frente e verso em que só um lado basta. */
  singleSideOk?: string[];
  /** Tudo fica "a conferir" (ex.: primeiro mês de uso). */
  reviewAll?: boolean;
  /** Última resposta antes destes arquivos: o que foi guardado depois dela veio no mesmo envio. */
  batchSince?: string | null;
}

export type StorePlan =
  | { action: "skip"; why: "not_requested" | "retry" }
  | { action: "insert" | "replace" | "merge"; isIncomplete: boolean; bothSides: boolean; needsReview: boolean; reviewReason: string | null };

type Side = "frente" | "verso";

export function sidesOf(lado: string | null | undefined): Set<Side> {
  if (lado === "frente_e_verso") return new Set<Side>(["frente", "verso"]);
  if (lado === "frente" || lado === "verso") return new Set<Side>([lado]);
  return new Set<Side>();
}

const fullName = (name: string | null | undefined) =>
  (name ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim();
/** Mesmo nome inteiro (sem acento, caixa ou espaço extra). Gêmeos costumam dividir sobrenome e até o primeiro nome. */
export const samePerson = (a: string | null | undefined, b: string | null | undefined) => !!fullName(a) && fullName(a) === fullName(b);

export function planStore(
  reading: DocReading,
  requested: string[],
  type: StoreDocType,
  current: CurrentDoc | null,
  opts: StoreOptions = {},
): StorePlan {
  const v = verdict(reading, requested);
  if (v === "not_requested" || v === "retry") return { action: "skip", why: v };
  const reasons: string[] = [];
  if (v === "accepted_review") reasons.push("documento cortado");
  const needsBoth = type.hasTwoSides && !(opts.singleSideOk ?? []).includes(type.code);
  const newSides = sidesOf(reading.lado);
  const unknownSide = needsBoth && reading.lado === "nao_se_aplica";
  if (unknownSide) reasons.push("lado não identificado");
  const incompleteWith = (sides: Set<Side>) => needsBoth && !unknownSide && sides.size < 2;
  const done = (action: "insert" | "replace" | "merge", sides: Set<Side>): StorePlan => {
    if (opts.reviewAll && !reasons.length) reasons.push("conferência de todos os documentos");
    return {
      action,
      isIncomplete: incompleteWith(sides),
      bothSides: needsBoth && sides.size === 2,
      needsReview: reasons.length > 0,
      reviewReason: reasons.length ? reasons.join("; ") : null,
    };
  };

  if (type.cardinality === "multiple" || !current) return done("insert", newSides);

  if (needsBoth && current.isIncomplete) {
    const had = sidesOf(current.reading?.lado);
    const addsSide = [...newSides].some((s) => !had.has(s));
    if (addsSide) return done("merge", new Set([...had, ...newSides]));
    // O mesmo lado de novo no mesmo envio (sem resposta no meio): a cliente mandou frente e verso e o
    // leitor chamou os dois pelo mesmo nome. Junta como os dois lados, para a equipe conferir.
    // Depois de uma resposta (ex.: o agente pediu outra foto), é foto refeita: substitui.
    const sameBatch = !!opts.batchSince && !!current.createdAt && current.createdAt > opts.batchSince;
    if (sameBatch && newSides.size > 0) {
      reasons.push("duas fotos lidas como o mesmo lado; confira se são frente e verso");
      return done("merge", new Set<Side>(["frente", "verso"]));
    }
    return done("replace", newSides);
  }
  if (!type.hasTwoSides && current.reading?.nome_titular && reading.nome_titular && !samePerson(current.reading.nome_titular, reading.nome_titular)) {
    reasons.push("mais de um documento do mesmo tipo no arquivo");
    return done("merge", newSides);
  }
  return done("replace", newSides);
}

export interface PdfPart {
  bytes: Uint8Array;
  mimeType: string;
  /** Graus no sentido horário a somar na página. */
  rotate: number;
}

/** Junta imagens (JPEG/PNG) e PDFs num PDF só. Outro formato de imagem: null (quem chama guarda o original). */
export async function buildPdf(parts: PdfPart[]): Promise<Uint8Array | null> {
  try {
    const out = await PDFDocument.create();
    for (const p of parts) {
      const mime = p.mimeType.toLowerCase().split(";")[0].trim();
      if (mime === "application/pdf") {
        const src = await PDFDocument.load(p.bytes, { ignoreEncryption: true });
        for (const page of await out.copyPages(src, src.getPageIndices())) {
          page.setRotation(degrees((page.getRotation().angle + p.rotate) % 360));
          out.addPage(page);
        }
        continue;
      }
      const img = mime === "image/png" ? await out.embedPng(p.bytes)
        : mime === "image/jpeg" || mime === "image/jpg" ? await out.embedJpg(p.bytes)
        : null;
      if (!img) return null;
      const page = out.addPage([img.width, img.height]);
      page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      page.setRotation(degrees(p.rotate % 360));
    }
    return out.getPageCount() ? await out.save() : null;
  } catch {
    return null;
  }
}

export interface WriteResult {
  id?: string;
  duplicate?: boolean;
  error?: string;
}

export interface StoreDeps {
  /** A mensagem já virou documento antes (mesma mensagem processada de novo). */
  alreadyStored(messageId: string): Promise<boolean>;
  loadType(code: string): Promise<StoreDocType | null>;
  loadCurrent(typeId: string): Promise<CurrentDoc | null>;
  download(bucket: string, path: string): Promise<Uint8Array | null>;
  upload(path: string, bytes: Uint8Array, mimeType: string): Promise<boolean>;
  remove(path: string): Promise<void>;
  insert(row: Record<string, unknown>): Promise<WriteResult>;
  replace(oldId: string, args: Record<string, unknown>): Promise<WriteResult>;
  finish(id: string, fields: Record<string, unknown>): Promise<void>;
  sha256(bytes: Uint8Array): Promise<string>;
  newPath(ext: string): string;
}

export interface StoreInput {
  organizationId: string;
  contactId: string;
  /** Mensagem de onde veio o arquivo: trava para não guardar duas vezes. */
  messageId: string;
  media: { bytes: Uint8Array; mimeType: string };
  reading: DocReading;
  requested: string[];
  contactName?: string | null;
  options?: StoreOptions;
}

export type StoreOutcome =
  | { status: "stored"; action: "insert" | "replace" | "merge"; documentId: string; typeName: string; isIncomplete: boolean; needsReview: boolean }
  | { status: "skipped"; why: "not_requested" | "retry" | "duplicate" | "unknown_type" | "already_stored" }
  | { status: "failed"; why: string };

export const EXTERNAL_SOURCE = "ai_agent";

export async function storeReading(deps: StoreDeps, input: StoreInput): Promise<StoreOutcome> {
  const { reading } = input;
  try {
    if (await deps.alreadyStored(input.messageId)) return { status: "skipped", why: "already_stored" };
    // Arquivo que não é nenhum tipo do catálogo: o agente diz que não é o que foi pedido (com a frase do leitor).
    if (reading.tipo === OTHER) return { status: "skipped", why: "not_requested" };
    const type = await deps.loadType(reading.tipo);
    if (!type) return { status: "skipped", why: "unknown_type" };
    const current = type.cardinality === "single" ? await deps.loadCurrent(type.id) : null;
    const plan = planStore(reading, input.requested, type, current, input.options);
    if (plan.action === "skip") return { status: "skipped", why: plan.why };

    const parts: PdfPart[] = [];
    if (plan.action === "merge" && current) {
      const prev = await deps.download(current.bucket, current.storagePath);
      if (!prev) return { status: "failed", why: "não consegui baixar o documento já guardado" };
      parts.push({ bytes: prev, mimeType: current.mimeType ?? "application/pdf", rotate: 0 });
    }
    parts.push({ bytes: input.media.bytes, mimeType: input.media.mimeType, rotate: reading.giro });
    const pdf = await buildPdf(parts);
    if (!pdf && parts.length > 1) return { status: "failed", why: "formato que não dá para juntar" };
    const bytes = pdf ?? input.media.bytes;
    const mimeType = pdf ? "application/pdf" : input.media.mimeType;
    const ext = pdf ? "pdf" : (mimeType.split("/")[1] ?? "bin");
    const path = deps.newPath(ext);
    if (!(await deps.upload(path, bytes, mimeType))) return { status: "failed", why: "falha ao enviar o arquivo" };

    const displayName = input.contactName ? `${type.name} — ${input.contactName}` : type.name;
    const fileName = `${type.code.toLowerCase()}.${ext}`;
    const hash = await deps.sha256(bytes);
    const common = { content_hash: hash, storage_path: path, file_name: fileName, mime_type: mimeType, size_bytes: bytes.length, display_name: displayName };
    const res = current && plan.action !== "insert"
      ? await deps.replace(current.id, common)
      : await deps.insert({
        ...common,
        organization_id: input.organizationId,
        entity_type: "contact",
        entity_id: input.contactId,
        document_type_id: type.id,
        bucket: "attachments",
        original_file_name: fileName,
        is_single: type.cardinality === "single",
      });
    if (res.duplicate || !res.id) {
      await deps.remove(path);
      return res.duplicate ? { status: "skipped", why: "duplicate" } : { status: "failed", why: res.error ?? "falha ao gravar" };
    }
    await deps.finish(res.id, {
      is_incomplete: plan.isIncomplete,
      both_sides_in_file: plan.bothSides,
      needs_review: plan.needsReview,
      review_reason: plan.reviewReason,
      ai_reading: plan.action === "merge" && current?.reading
        ? { ...reading, lado: plan.bothSides ? "frente_e_verso" : reading.lado, anterior: current.reading }
        : reading,
      external_source: EXTERNAL_SOURCE,
      external_ref: input.messageId,
    });
    return { status: "stored", action: plan.action, documentId: res.id, typeName: type.name, isIncomplete: plan.isIncomplete, needsReview: plan.needsReview };
  } catch (e) {
    return { status: "failed", why: e instanceof Error ? e.message : String(e) };
  }
}

/** Dependências reais com o cliente service role do Supabase. */
export function supabaseStoreDeps(admin: any, organizationId: string, contactId: string): StoreDeps {
  const isDup = (e: any) => e?.code === "23505";
  return {
    async alreadyStored(messageId) {
      const { data } = await admin.from("documents").select("id")
        .eq("organization_id", organizationId).eq("external_source", EXTERNAL_SOURCE).eq("external_ref", messageId).limit(1);
      return (data ?? []).length > 0;
    },
    async loadType(code) {
      const { data } = await admin.from("document_types")
        .select("id, code, name, cardinality, has_two_sides, organization_id")
        .eq("code", code).is("deleted_at", null)
        .or(`organization_id.is.null,organization_id.eq.${organizationId}`);
      const row = (data ?? []).sort((a: any, b: any) => (a.organization_id ? -1 : 1) - (b.organization_id ? -1 : 1))[0];
      return row ? { id: row.id, code: row.code, name: row.name, cardinality: row.cardinality, hasTwoSides: !!row.has_two_sides } : null;
    },
    async loadCurrent(typeId) {
      const { data } = await admin.from("documents")
        .select("id, is_incomplete, ai_reading, bucket, storage_path, mime_type, created_at")
        .eq("organization_id", organizationId).eq("entity_type", "contact").eq("entity_id", contactId)
        .eq("document_type_id", typeId).eq("is_current", true).maybeSingle();
      return data
        ? { id: data.id, isIncomplete: !!data.is_incomplete, reading: data.ai_reading ?? null, bucket: data.bucket, storagePath: data.storage_path, mimeType: data.mime_type, createdAt: data.created_at ?? null }
        : null;
    },
    async download(bucket, path) {
      const { data, error } = await admin.storage.from(bucket).download(path);
      return error || !data ? null : new Uint8Array(await data.arrayBuffer());
    },
    async upload(path, bytes, mimeType) {
      const { error } = await admin.storage.from("attachments").upload(path, bytes, { contentType: mimeType, upsert: false });
      return !error;
    },
    async remove(path) {
      await admin.storage.from("attachments").remove([path]);
    },
    async insert(row) {
      const { data, error } = await admin.from("documents").insert(row).select("id").single();
      return error ? { duplicate: isDup(error), error: error.message } : { id: data.id };
    },
    async replace(oldId, a) {
      const { data, error } = await admin.rpc("replace_document_single_v1", {
        _old_id: oldId, _content_hash: a.content_hash, _storage_path: a.storage_path, _file_name: a.file_name,
        _original_file_name: a.file_name, _mime_type: a.mime_type, _size_bytes: a.size_bytes, _uploaded_by: null,
        _bucket: "attachments", _display_name: a.display_name,
      });
      return error ? { duplicate: isDup(error), error: error.message } : { id: data as string };
    },
    async finish(id, fields) {
      await admin.from("documents").update(fields).eq("id", id);
    },
    async sha256(bytes) {
      const d = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
      return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
    },
    newPath(ext) {
      return `${organizationId}/${crypto.randomUUID()}.${ext}`;
    },
  };
}
