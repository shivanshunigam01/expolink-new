'use client';
import { useState } from 'react';
import Link from 'next/link';
import { FileText, ShieldCheck } from 'lucide-react';
import { Title } from '@/components/panel';
import { Confirm, ErrorNote, Field, Load, Note, Sheet, Success, Submit } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { VENDOR_DOCS, docState } from '@/lib/kyc';

const fileUrl = (kind) => `/api/vendor/kyc/documents/${kind}/file`;

function Preview({ kind, title, onClose }) {
  return (
    <Sheet title={title} onClose={onClose}>{(close) => (
      <div className="space-y-3">
        <iframe title={title} src={fileUrl(kind)} className="h-[70vh] w-full rounded-lg border border-line" />
        <a className="btn btn-quiet w-full" href={fileUrl(kind)} target="_blank" rel="noreferrer">Open in new tab</a>
        <button type="button" className="btn w-full" onClick={close}>Close</button>
      </div>
    )}</Sheet>
  );
}

function DocCard({ spec, doc, kyc, locked, onUploaded }) {
  const [docType, setDocType] = useState(doc?.docType ?? spec.types[0][0]);
  const [number, setNumber] = useState('');
  const [pan, setPan] = useState('');
  const [holderName, setHolderName] = useState('');
  const [accountLast4, setAccountLast4] = useState('');
  const [ifsc, setIfsc] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [zoom, setZoom] = useState(false);
  const [stateLabel, tone] = docState(doc, kyc.status);
  const canEdit = !locked || doc?.status === 'rejected';

  const upload = useAction(async () => {
    const body = new FormData();
    if (!file) throw new Error('Choose a JPG, PNG, WebP or PDF under 5 MB');
    body.append('file', file);
    if (spec.kind === 'identity') { body.append('docType', docType); body.append('number', number); }
    else if (spec.kind === 'pan') body.append('pan', pan.toUpperCase());
    else if (spec.kind === 'business') { body.append('docType', docType); body.append('number', docType === 'gst_certificate' ? number.toUpperCase() : number); }
    else { body.append('docType', docType); body.append('holderName', holderName); body.append('accountLast4', accountLast4); body.append('ifsc', ifsc.toUpperCase()); }
    await api('POST', `/vendor/kyc/documents/${spec.kind}`, body);
    setFile(null); setPreview(null);
    await onUploaded();
  });

  const onPick = (f) => {
    setFile(f);
    if (f?.type.startsWith('image/')) setPreview(URL.createObjectURL(f));
    else setPreview(null);
  };

  return (
    <article className="card space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="text-lg font-semibold">{spec.title}</h2>
        <span className={`rounded-full px-3 py-0.5 text-sm font-semibold ${tone === 'go' ? 'bg-[#e1f5ec] text-go' : tone === 'stop' ? 'bg-[#fbe9ec] text-stop' : tone === 'brand' ? 'bg-[#e4ecfe] text-blue' : 'bg-hall text-slate'}`}>{stateLabel}</span>
      </div>
      {spec.hint && <p className="text-sm text-slate">{spec.hint}</p>}
      {doc?.note && <Note>{doc.note}</Note>}
      {doc?.hasFile && (
        <motionView doc={doc} preview={preview} file={file} onZoom={() => setZoom(true)} />
      )}
      {zoom && <Preview kind={spec.kind} title={spec.title} onClose={() => setZoom(false)} />}
      {canEdit && <>
        <label className="block text-sm font-medium">Document type
          <select className="field mt-1" value={docType} onChange={(e) => setDocType(e.target.value)}>{spec.types.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
        {spec.kind === 'identity' && <Field label={docType === 'masked_aadhaar' ? 'Last 4 digits of Aadhaar' : 'ID number'} value={number} onChange={(e) => setNumber(e.target.value)} maxLength={docType === 'masked_aadhaar' ? 4 : 40} inputMode={docType === 'masked_aadhaar' ? 'numeric' : undefined} />}
        {spec.kind === 'pan' && <Field label="Business PAN" value={pan} onChange={(e) => setPan(e.target.value)} maxLength={10} />}
        {spec.kind === 'business' && <Field label={docType === 'gst_certificate' ? 'GSTIN (15 characters)' : 'Registration number'} value={number} onChange={(e) => setNumber(e.target.value)} maxLength={docType === 'gst_certificate' ? 15 : 40} />}
        {spec.kind === 'bank' && <>
          <Field label="Account holder name" value={holderName} onChange={(e) => setHolderName(e.target.value)} maxLength={120} />
          <Field label="Last 4 digits of account number" value={accountLast4} onChange={(e) => setAccountLast4(e.target.value)} maxLength={4} inputMode="numeric" />
          <Field label="IFSC" value={ifsc} onChange={(e) => setIfsc(e.target.value)} maxLength={11} />
        </>}
        <label className="block text-sm font-medium">File (JPG, PNG, WebP or PDF, max 5 MB)
          <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" className="mt-1 block w-full text-sm" onChange={(e) => onPick(e.target.files?.[0] ?? null)} />
        </label>
        {preview && /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="" className="max-h-40 rounded-lg object-cover" />}
        {file?.type === 'application/pdf' && <p className="text-sm text-slate"><FileText className="mr-1 inline" size={16} aria-hidden />{file.name}</p>}
        <ErrorNote>{upload.error}</ErrorNote>
        <Submit type="button" busy={upload.busy} className="w-full sm:w-auto" onClick={() => upload.run()}>Upload</Submit>
      </>}
    </article>
  );
}

function motionView({ doc, preview, file, onZoom }) {
  return (
    <motionInner doc={doc} preview={preview} file={file} onZoom={onZoom} />
  );
}

function motionInner({ doc, preview, file, onZoom }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg bg-hall p-3">
      {preview ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={preview} alt="" className="size-16 rounded object-cover" /> : <FileText className="text-blue" aria-hidden />}
      <button type="button" className="link text-sm" onClick={onZoom}>{file ? file.name : 'View uploaded file'}</button>
      {doc?.number && <span className="text-sm text-slate num">{doc.number}{doc.ifsc ? ` · ${doc.ifsc}` : ''}</span>}
    </div>
  );
}

export default function VerifyPage() {
  const q = useGet('/vendor/kyc');
  const [success, setSuccess] = useState(false);
  const kyc = q.data?.kyc;
  const locked = kyc && (kyc.status === 'submitted' || kyc.status === 'verified');
  const done = kyc?.documents?.filter((d) => d.hasFile).length ?? 0;
  const canSubmit = kyc && done === 4 && kyc.status !== 'verified' && (kyc.status === 'not_submitted' || kyc.status === 'rejected' || kyc.documents.some((d) => d.status === 'rejected'));

  return (
    <Load q={q}>{({ kyc: data }) => <>
      <Title sub="Upload your business documents so ExpoLink can verify you before products go on sale.">Verify your business</Title>
      {data.status === 'verified' && <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[#e1f5ec] px-4 py-2 font-semibold text-go"><ShieldCheck size={18} aria-hidden />Verified business</p>}
      {data.status === 'rejected' && data.note && <Note>{data.note}</Note>}
      {data.status === 'submitted' && <Note>Your documents are with ExpoLink. We usually review within 1 working day.</Note>}
      {data.status === 'not_submitted' && <Note>Nothing goes on sale until an admin verifies these documents. <Link className="link" href="/vendor/products">You can still add products</Link> while you wait.</Note>}
      <p className="mb-6 text-sm text-slate"><strong className="text-ink">Privacy:</strong> We collect this only to confirm your business and prevent fraud. Only ExpoLink admins can view your documents; they are stored privately, not on public URLs.</p>
      <p className="mb-4 font-medium">{done} of 4 documents added</p>
      <div className="stagger mb-8 space-y-4">
        {VENDOR_DOCS.map((spec) => (
          <DocCard key={spec.kind} spec={spec} doc={data.documents.find((d) => d.kind === spec.kind)} kyc={data} locked={locked} onUploaded={() => q.mutate()} />
        ))}
      </div>
      {canSubmit && (
        <Confirm label="Submit for review" title="Send documents to ExpoLink?" tone="brand" className="btn w-full sm:w-auto" onConfirm={async () => { await api('POST', '/vendor/kyc/submit', {}); await q.mutate(); setSuccess(true); }}>
          We will check your files and let you know if anything needs fixing.
        </Confirm>
      )}
      {success && <Success title="Documents sent" onClose={() => setSuccess(false)}>We usually review within 1 working day.</Success>}
    </>}</Load>
  );
}