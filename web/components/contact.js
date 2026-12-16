'use client';
import { useState } from 'react';
import { api, formData, useAction } from '@/lib/api';
import { ErrorNote, Field, Submit } from './ui';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const send = useAction(async (data) => { await api('POST', '/contact', data); setSent(true); });
  if (sent) return <p role="status" className="rounded-lg bg-[#e1f5ec] p-5 text-lg font-semibold text-go">Message sent. We will reply to your email.</p>;
  return (
    <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => send.run(formData(e))}>
      <Field label="Name" name="name" required maxLength={80} autoComplete="name" />
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <div className="sm:col-span-2"><Field label="Phone (optional)" name="phone" type="tel" maxLength={20} autoComplete="tel" /></div>
      <div className="sm:col-span-2"><Field label="Message" name="message" required rows={4} maxLength={2000} /></div>
      <div className="space-y-3 sm:col-span-2"><ErrorNote>{send.error}</ErrorNote><Submit busy={send.busy}>Send message</Submit></div>
    </form>
  );
}
