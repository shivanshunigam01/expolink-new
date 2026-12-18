import { createReadStream, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { z } from 'zod';
import { config } from './config.js';
import { fail, HttpError, parse, text } from './http.js';
import { Product } from './models.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'storage', 'kyc');

if (config.cloudinary) cloudinary.config({ ...config.cloudinary, secure: true });

export const KYC_KINDS = ['identity', 'pan', 'business', 'bank'];
const ID_TYPES = ['masked_aadhaar', 'pan_card', 'voter_id', 'passport', 'driving_licence'];
const BUSINESS_TYPES = ['gst_certificate', 'udyam', 'shop_establishment', 'trade_licence'];
const BANK_TYPES = ['cancelled_cheque', 'bank_statement'];

const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
}).single('file');

export const kycUpload = (req, res, next) => receive(req, res, (e) =>
  next(e ? new HttpError(400, e.code === 'LIMIT_FILE_SIZE' ? 'Use a file under 5 MB' : 'Could not read that file') : undefined));

export const isKycFile = (b) => {
  if (!b?.length) return false;
  if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return { format: 'jpg', mime: 'image/jpeg' };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { format: 'png', mime: 'image/png' };
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return { format: 'webp', mime: 'image/webp' };
  if (b.toString('latin1', 0, 4) === '%PDF') return { format: 'pdf', mime: 'application/pdf' };
  return null;
};

export const maskPan = (pan) => `${pan.slice(0, 5)}****${pan.slice(9)}`;
export const maskAccount = (last4) => `****${last4}`;
export const maskGst = (gst) => `${gst.slice(0, 2)}*********${gst.slice(12)}`;

export const ensureKyc = (vendor) => {
  if (!vendor.kyc) vendor.kyc = { status: 'not_submitted', documents: [], history: [] };
  if (!vendor.kyc.documents) vendor.kyc.documents = [];
  if (!vendor.kyc.history) vendor.kyc.history = [];
  return vendor.kyc;
};

export const docFor = (vendor, kind) => ensureKyc(vendor).documents.find((d) => d.kind === kind);

export const canEditKyc = (vendor, kind) => {
  const k = ensureKyc(vendor);
  if (['not_submitted', 'rejected'].includes(k.status)) return true;
  const doc = docFor(vendor, kind);
  return doc?.status === 'rejected';
};

export const kycMissing = (vendor) => vendor.status === 'approved' && ensureKyc(vendor).status !== 'verified';

export const pushHistory = (vendor, by, action, note) => {
  ensureKyc(vendor).history.push({ at: new Date(), by: by?._id ?? by, action, note });
};

export function validateFields(kind, body) {
  const upper = (s) => String(s ?? '').trim().toUpperCase();
  if (kind === 'identity') {
    const data = parse(z.object({
      docType: z.enum(ID_TYPES),
      number: z.string().trim().min(1, 'Enter the document number or last 4 digits'),
    }), body);
    if (data.docType === 'masked_aadhaar') {
      if (/^\d{12}$/.test(data.number)) fail(400, 'Enter only the last 4 digits of your masked Aadhaar, not the full 12-digit number');
      if (!/^\d{4}$/.test(data.number)) fail(400, 'Enter the last 4 digits of your masked Aadhaar');
      return { docType: data.docType, number: data.number };
    }
    return { docType: data.docType, number: data.number.slice(0, 40) };
  }
  if (kind === 'pan') {
    const pan = upper(body.pan ?? body.number);
    if (!PAN_RE.test(pan)) fail(400, 'Enter a valid business PAN (e.g. ABCDE1234F)');
    return { docType: 'business_pan', number: maskPan(pan) };
  }
  if (kind === 'business') {
    const data = parse(z.object({ docType: z.enum(BUSINESS_TYPES), number: z.string().trim().min(1) }), body);
    if (data.docType === 'gst_certificate') {
      const gst = upper(data.number);
      if (!GSTIN_RE.test(gst)) fail(400, 'Enter a valid 15-character GSTIN');
      return { docType: data.docType, number: maskGst(gst) };
    }
    return { docType: data.docType, number: data.number.slice(0, 40) };
  }
  if (kind === 'bank') {
    const data = parse(z.object({
      docType: z.enum(BANK_TYPES),
      holderName: text(120),
      accountLast4: z.string().trim().regex(/^\d{4}$/, 'Enter the last 4 digits of the account number'),
      ifsc: z.string().trim().transform(upper).refine((v) => IFSC_RE.test(v), 'Enter a valid IFSC code'),
    }), body);
    return {
      docType: data.docType,
      holderName: data.holderName,
      number: data.accountLast4,
      ifsc: data.ifsc,
    };
  }
  fail(400, 'Unknown document type');
}

async function deleteStored(file) {
  if (!file?.id) return;
  if (file.id.startsWith('local:')) {
    const path = join(root, file.id.slice(6));
    try { rmSync(path, { force: true }); } catch { /* already gone */ }
    return;
  }
  if (config.cloudinary) {
    try { await cloudinary.uploader.destroy(file.id, { resource_type: 'auto', type: 'authenticated' }); } catch { /* best effort */ }
  }
}

export async function storeKycFile(vendorId, kind, buffer, format) {
  if (config.cloudinary) {
    const result = await new Promise((resolve, reject) => cloudinary.uploader.upload_stream(
      { folder: 'expolink-kyc', type: 'authenticated', resource_type: 'auto', format },
      (err, ok) => (err ? reject(err) : resolve(ok)),
    ).end(buffer));
    return { id: result.public_id, format: result.format || format, bytes: buffer.length };
  }
  mkdirSync(root, { recursive: true });
  const rel = `${vendorId}-${kind}.${format}`;
  const path = join(root, rel);
  writeFileSync(path, buffer);
  return { id: `local:${rel}`, format, bytes: buffer.length };
}

export async function deleteVendorKyc(vendor) {
  for (const doc of ensureKyc(vendor).documents) await deleteStored(doc.file);
  try { rmSync(join(root, vendor.id), { recursive: true, force: true }); } catch { /* noop */ }
}

export async function replaceDocument(vendor, kind, fields, buffer) {
  const meta = isKycFile(buffer);
  if (!meta) fail(400, 'Use a JPG, PNG, WebP or PDF file');
  const k = ensureKyc(vendor);
  const prev = docFor(vendor, kind);
  if (prev?.file) await deleteStored(prev.file);
  const file = await storeKycFile(vendor.id, kind, buffer, meta.format);
  const entry = {
    kind,
    ...fields,
    file,
    status: 'pending',
    note: undefined,
    uploadedAt: new Date(),
  };
  const idx = k.documents.findIndex((d) => d.kind === kind);
  if (idx >= 0) k.documents[idx] = entry; else k.documents.push(entry);
  vendor.markModified('kyc');
}

export const allKindsPresent = (vendor) => KYC_KINDS.every((kind) => {
  const d = docFor(vendor, kind);
  return d?.file?.id;
});

export async function approveVendor(vendor, reviewer) {
  const k = ensureKyc(vendor);
  k.status = 'verified';
  k.reviewedAt = new Date();
  k.reviewedBy = reviewer._id;
  k.note = undefined;
  vendor.status = 'approved';
  vendor.markModified('kyc');
  await vendor.save();
  await Product.updateMany({ vendor: vendor._id }, { listed: true });
  return vendor;
}

export function kycView(vendor, { includeHistory = false } = {}) {
  const k = ensureKyc(vendor);
  const documents = k.documents.map((d) => ({
    kind: d.kind,
    docType: d.docType,
    number: d.kind === 'bank' ? maskAccount(d.number) : d.number,
    holderName: d.holderName,
    ifsc: d.ifsc,
    status: d.status,
    note: d.note,
    uploadedAt: d.uploadedAt,
    hasFile: Boolean(d.file?.id),
  }));
  const out = {
    status: k.status,
    submittedAt: k.submittedAt,
    reviewedAt: k.reviewedAt,
    note: k.note,
    documents,
  };
  if (includeHistory) {
    out.history = k.history.map((h) => ({ at: h.at, action: h.action, note: h.note, by: h.by }));
  }
  return out;
}

export function vendorListKyc(vendor) {
  const k = ensureKyc(vendor);
  let label = k.status;
  if (kycMissing(vendor)) label = 'missing';
  return { status: k.status, label, missing: kycMissing(vendor) };
}

export async function sendKycFile(req, res, vendor, kind) {
  const doc = docFor(vendor, kind);
  if (!doc?.file?.id) fail(404, 'Not found');
  if (doc.file.id.startsWith('local:')) {
    const path = join(root, doc.file.id.slice(6));
    const mime = doc.file.format === 'pdf' ? 'application/pdf' : `image/${doc.file.format === 'jpg' ? 'jpeg' : doc.file.format}`;
    res.set('cache-control', 'private, max-age=300');
    return createReadStream(path).on('error', () => fail(404, 'Not found')).pipe(res.type(mime));
  }
  if (!config.cloudinary) fail(404, 'Not found');
  const expires = Math.floor(Date.now() / 1000) + 300;
  const url = cloudinary.utils.private_download_url(doc.file.id, doc.file.format, {
    resource_type: 'auto',
    type: 'authenticated',
    expires_at: expires,
  });
  res.redirect(url);
}