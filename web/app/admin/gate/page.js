'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { CircleCheck, CircleX } from 'lucide-react';
import { Title } from '@/components/panel';
import { Empty, ErrorNote, Field, Load, Picker, Submit } from '@/components/ui';
import { api, formData, useAction, useGet } from '@/lib/api';
import { inputDate } from '@/lib/format';
import { haptic } from '@/lib/motion';

function Camera({ onCode }) {
  const video = useRef(null), [error, setError] = useState('');
  useEffect(() => {
    let stream, timer, stopped = false;
    const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
    const tick = () => {
      const v = video.current;
      if (stopped || !v) return;
      if (v.videoWidth) {
        const scale = Math.min(1, 640 / v.videoWidth);
        canvas.width = v.videoWidth * scale; canvas.height = v.videoHeight * scale;
        ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
        const hit = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
        if (hit?.data) return onCode(hit.data);
      }
      timer = setTimeout(tick, 150);
    };
    (async () => {
      try {
        if (!navigator.mediaDevices) throw new Error('insecure');
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        video.current.srcObject = stream; await video.current.play(); tick();
      } catch (e) { if (!stopped) setError(e.name === 'NotAllowedError' ? 'Camera access is blocked. Allow it in your browser settings, or type the code below.' : 'The camera could not start. Type the code below instead.'); }
    })();
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()); };
  }, [onCode]);
  return error ? <ErrorNote>{error}</ErrorNote> : <video ref={video} muted playsInline className="aspect-square w-full rounded-xl bg-ink object-cover" aria-label="Camera view" />;
}
export default function Gate() {
  const expos = useGet('/admin/expos'), [expo, setExpo] = useState(''), [camera, setCamera] = useState(false), [result, setResult] = useState(null);
  const check = useAction(async (code) => { setCamera(false); const r = await api('POST', '/admin/tickets/scan', { code, expo }); haptic(r.admitted ? [25] : [80, 60, 80]); setResult({ ...r, at: Date.now() }); });
  const run = useRef(check.run); run.current = check.run;
  const onCode = useCallback((c) => run.current(c), []);
  const again = () => { setResult(null); setCamera(true); };
  return <div className="max-w-md"><Title sub="Point the camera at a pass. Each one works once.">Gate check-in</Title><Load q={expos}>{({ items }) => {
    const running = items.filter((e) => e.status === 'published' && inputDate(e.endDate) >= inputDate());
    if (!running.length) return <Empty title="No expo to check in for" href="/admin/expos" action="Go to expos">Publish an expo first.</Empty>;
    return <div className="space-y-5"><Picker label="Which expo is this gate for?" value={expo} placeholder="Choose an expo" onChange={(v) => { setExpo(v); setResult(null); setCamera(false); }} options={running.map((e) => ({ value: e.id ?? e._id, label: e.title, detail: e.city }))} />
      {expo && result && <div key={result.at} role="alert" className={`pop rounded-2xl p-6 text-white shadow-[0_20px_50px_-20px_currentColor] ${result.admitted ? 'bg-gradient-to-br from-go to-[#13a06e]' : 'bg-gradient-to-br from-stop to-[#e0475d]'}`} style={{ animation: 'pop .5s var(--ease-spring) both, flash .9s ease-out .1s' }}>{result.admitted ? <CircleCheck size={48} aria-hidden /> : <CircleX size={48} aria-hidden />}<h2 className="mt-3 text-3xl">{result.admitted ? 'Let them in' : 'Do not admit'}</h2>{result.reason && <p className="mt-2 text-lg font-semibold">{result.reason}</p>}{result.ticket && <p className="mt-2 text-lg">{result.ticket.attendeeName}, {result.ticket.typeName}</p>}</div>}
      {expo && (camera ? <><Camera onCode={onCode} /><button className="btn btn-quiet w-full" onClick={() => setCamera(false)}>Stop camera</button></> : <button className="btn min-h-14 w-full text-lg" onClick={again}>{result ? 'Scan next ticket' : 'Scan with camera'}</button>)}
      <ErrorNote>{check.error}</ErrorNote>
      {expo && <form className="flex items-end gap-2" onSubmit={(e) => { const f = e.currentTarget; check.run(formData(e).code).then(() => f.reset()); }}><div className="flex-1"><Field label="Or type the code under the QR" name="code" required maxLength={60} autoComplete="off" autoCapitalize="characters" /></div><Submit busy={check.busy} className="btn-quiet">Check</Submit></form>}</div>;
  }}</Load></div>;
}
