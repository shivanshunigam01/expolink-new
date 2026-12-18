'use client';
import { use, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Title, useRefreshBadges } from '@/components/panel';
import { toast } from '@/components/toast';
import { Confirm, ErrorNote, Field, Load, Note, Sheet, Status, Submit, Success } from '@/components/ui';
import { api, useAction, useGet } from '@/lib/api';
import { VENDOR_DOCS } from '@/lib/kyc';
import { longDate } from '@/lib/format';

const reasons = ['Blurry scan', 'Name does not match', 'Expired document', 'Wrong document type', 'Other'];

const fileUrl = (id, kind) => `/api/admin/vendors/${id}/kyc/${kind}/file`;

function DocReview({ vendorId, spec, doc, onChange }) {
  const [zoom, setZoom] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [note, setNote] = useState('');
  const [custom, setCustom] = useState('');
  const accept = useAction(async () => { await api('POST', `/admin/vendors/${vendorId}/kyc/documents/${spec.kind}`, { status: 'accepted' }); await onChange(); toast('Document accepted'); });
  const reject = useAction(async () => {
    const text = (custom || note).trim();
    if (text.length < 3) throw new Error('Say why this document was rejected');
    await api('POST', `/admin/vendors/${vendorId}/kyc/documents/${spec.kind}`, { status: 'rejected', note: text });
    await onChange();
    setRejectOpen(false);
    toast('Document rejected', 'info');
  });
  if (!doc?.hasFile) return <article className="card p-4"><h2 className="font-semibold">{spec.title}</h2><p className="text-slate">Not uploaded yet.</p></article>;
  return (
    <article className="card space-y-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{spec.title}</h2>
        <Status value={doc.status === 'accepted' ? 'approved' : doc.status === 'rejected' ? 'cancelled' : 'pending'} />
      </div>
      <p className="text-sm text-slate">{spec.types.find(([id]) => id === doc.docType)?.[1] ?? doc.docType}</p>
      <p className="num text-sm">{doc.number}{doc.holderName ? ` · ${doc.holderName}` : ''}{doc.ifsc ? ` · ${doc.ifsc}` : ''}</p>
      <p className="text-xs text-slate">Uploaded {longDate(doc.uploadedAt)}</p>
      {doc.note && <Note>{doc.note}</Note>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-quiet btn-sm" onClick={() => setZoom(true)}>Preview</button>
        <a className="btn btn-quiet btn-sm" href={fileUrl(vendorId, spec.kind)} target="_blank" rel="noreferrer">Open</a>
      </div>
      {zoom && <Sheet title={spec.title} onClose={() => setZoom(false)}>{(close) => (
        <div className="space-y-3">
          <iframe title={spec.title} src={fileUrl(vendorId, spec.kind)} className="h-[70vh] w-full rounded-lg border border-line" />
          <button type="button" className="btn w-full" onClick={close}>Close</button>
        </div>
      )}</Sheet>}
      <div className="flex flex-wrap gap-2">
        <Submit type="button" busy={accept.busy} className="btn-sm" onClick={() => accept.run()}>Accept</Submit>
        <button type="button" className="btn btn-stop btn-sm" onClick={() => setRejectOpen(true)}>Reject</button>
        {rejectOpen && <Sheet title={`Reject ${spec.title}`} onClose={() => setRejectOpen(false)}>{(close) => (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">{reasons.map((r) => <button key={r} type="button" className={`press rounded-full px-3 py-1 text-sm font-semibold ${note === r ? 'bg-ink text-white' : 'bg-hall'}`} onClick={() => { setNote(r); setCustom(''); }}>{r}</button>)}</div>
            <Field label="Details" value={custom} onChange={(e) => { setCustom(e.target.value); setNote(''); }} />
            <ErrorNote>{reject.error}</ErrorNote>
            <Submit type="button" busy={reject.busy} className="btn-danger w-full" onClick={() => reject.run()}>Reject document</Submit>
            <button type="button" className="btn btn-quiet w-full" onClick={close}>Go back</button>
          </div>
        )}</Sheet>}
      </div>
    </article>
  );
}

export default function VendorDetail({ params }) {
  const { id } = use(params);
  const q = useGet(`/admin/vendors/${id}`);
  const badges = useRefreshBadges();
  const [ok, setOk] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const verify = useAction(async () => { await api('POST', `/admin/vendors/${id}/kyc/verify`, {}); await q.mutate(); badges(); setOk(true); toast('Vendor approved'); });
  const rejectAll = useAction(async () => { await api('POST', `/admin/vendors/${id}/kyc/reject`, { note: rejectNote }); await q.mutate(); badges(); setRejectOpen(false); toast('Vendor rejected', 'info'); });

  return (
    <Load q={q}>{({ vendor }) => {
      const allAccepted = VENDOR_DOCS.every((s) => vendor.kyc.documents.find((d) => d.kind === s.kind)?.status === 'accepted');
      return <>
        <Link href="/admin/vendors" className="link mb-4 inline-flex items-center gap-1 text-sm"><ArrowLeft size={16} aria-hidden />All vendors</Link>
        <Title sub={[vendor.city, vendor.user?.email, vendor.user?.phone].filter(Boolean).join(' · ')}>{vendor.businessName}</Title>
        <div className="mb-6 flex flex-wrap gap-2">
          <Status value={vendor.status} />
          <span className="rounded-full bg-hall px-3 py-1 text-sm font-semibold">KYC: {vendor.kyc.status}</span>
          <span className="text-sm text-slate">Joined {longDate(vendor.createdAt)}</span>
        </div>
        <p className="mb-6 text-slate">{vendor.user?.name} · {vendor.description}</p>
        <div className="stagger mb-10 grid gap-4 lg:grid-cols-2">
          {VENDOR_DOCS.map((spec) => (
            <DocReview key={spec.kind} vendorId={id} spec={spec} doc={vendor.kyc.documents.find((d) => d.kind === spec.kind)} onChange={() => q.mutate()} />
          ))}
        </div>
        <motionBar allAccepted={allAccepted} verify={verify} rejectOpen={rejectOpen} setRejectOpen={setRejectOpen} rejectNote={rejectNote} setRejectNote={setRejectNote} rejectAll={rejectAll} />
        <section className="card mt-10 p-4">
          <h2 className="mb-3 text-lg font-semibold">History</h2>
          {vendor.kyc.history?.length ? <ul className="space-y-2 text-sm">{vendor.kyc.history.map((h, i) => <li key={i}><strong>{h.action}</strong> · {longDate(h.at)}{h.note ? `: ${h.note}` : ''}</li>)}</ul> : <p className="text-slate">No history yet.</p>}
        </section>
        {ok && <Success title="Vendor approved" onClose={() => setOk(false)}>Their products are on sale now.</Success>}
      </>;
    }}</Load>
  );
}

function motionBar({ allAccepted, verify, rejectOpen, setRejectOpen, rejectNote, setRejectNote, rejectAll }) {
  return (
    <div className="glass sticky bottom-20 z-[5] -mx-4 flex flex-wrap gap-3 border-t border-line/70 bg-white/90 p-4 lg:bottom-0">
      {allAccepted ? (
        <Confirm label="Approve vendor" title="Approve this vendor?" tone="brand" className="btn" onConfirm={() => verify.run()}>
          Products go on sale after approval.
        </Confirm>
      ) : <button type="button" className="btn" disabled>Approve vendor</button>}
      <button type="button" className="btn btn-stop" onClick={() => setRejectOpen(true)}>Reject</button>
      {rejectOpen && <Sheet title="Reject vendor" onClose={() => setRejectOpen(false)}>{(close) => (
        <div className="space-y-3">
          <Field label="Reason for the vendor" value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
          <ErrorNote>{rejectAll.error}</ErrorNote>
          <Submit type="button" busy={rejectAll.busy} className="btn-danger w-full" onClick={async () => { await rejectAll.run(); close(); }}>Reject vendor</Submit>
        </div>
      )}</Sheet>}
    </div>
  );
}