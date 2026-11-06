import React, { useEffect, useRef, useState } from 'react';
import api from '../api/client';
import { BookmarkCheck, BookmarkPlus, Bot, Check, FileText, Loader2, MessageCircle, Paperclip, Send, X } from 'lucide-react';

const QUICK_PROMPTS = ['Give me today’s business summary', 'Open worker onboarding', 'Show pending approvals', 'Open payroll'];

export default function SonaliAiInbox({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [rememberedMessageIds, setRememberedMessageIds] = useState(() => new Set());
  const [attachments, setAttachments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    if (!open || conversationId) return undefined;
    let active = true;
    (async () => {
      try {
        const [statusResponse, conversationsResponse, memoriesResponse] = await Promise.all([
          api.get('/ai/status'), api.get('/ai/conversations'), api.get('/ai/memories'),
        ]);
        if (!active) return;
        setConfigured(Boolean(statusResponse.data?.configured));
        setRememberedMessageIds(new Set((memoriesResponse.data || []).map(memory => memory.sourceMessageId)));
        const existing = conversationsResponse.data?.[0];
        const conversation = existing || (await api.post('/ai/conversations')).data;
        const conversationResponse = await api.get(`/ai/conversations/${conversation.id}/messages`);
        if (!active) return;
        setConversationId(conversation.id);
        setMessages(conversationResponse.data?.messages || []);
      } catch {
        if (active) setError('Sonali AI is unavailable right now. Please try again shortly.');
      }
    })();
    return () => { active = false; };
  }, [open, conversationId]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, sending, open]);

  const sendMessage = async (event, preset) => {
    event?.preventDefault();
    const content = (preset || input).trim();
    if (!content || !conversationId || sending) return;
    setError('');
    setInput('');
    const temporaryId = `draft-${Date.now()}`;
    setMessages(current => [...current, { id: temporaryId, role: 'USER', content, actions: [] }]);
    setSending(true);
    try {
      await api.post(`/ai/conversations/${conversationId}/messages`, { content, attachmentIds: attachments.map(attachment => attachment.id) });
      const conversationResponse = await api.get(`/ai/conversations/${conversationId}/messages`);
      setMessages(conversationResponse.data?.messages || []);
      setAttachments([]);
    } catch (requestError) {
      setMessages(current => current.filter(message => message.id !== temporaryId));
      setInput(content);
      setError(requestError.response?.data?.error || 'Sonali AI could not process that request.');
    } finally {
      setSending(false);
    }
  };

  const uploadAttachments = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length || !conversationId || uploading) return;
    if (attachments.length + files.length > 5) { setError('Attach up to five documents to one request.'); return; }
    setUploading(true); setError('');
    try {
      const form = new FormData();
      files.forEach(file => form.append('files', file));
      const response = await api.post(`/ai/conversations/${conversationId}/attachments`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setAttachments(current => [...current, ...(response.data?.attachments || [])]);
    } catch (requestError) { setError(requestError.response?.data?.error || 'Document upload failed.'); } finally { setUploading(false); }
  };

  const rememberMessage = async (message) => {
    if (rememberedMessageIds.has(message.id)) return;
    try {
      const response = await api.post(`/ai/messages/${message.id}/remember`);
      setRememberedMessageIds(current => new Set([...current, response.data.sourceMessageId]));
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to save this AI memory.');
    }
  };

  const confirmAction = async (action) => {
    try {
      const response = await api.post(`/ai/actions/${action.id}/confirm`);
      setMessages(current => current.map(message => ({ ...message, actions: (message.actions || []).map(item => item.id === action.id ? response.data : item) })));
      const page = action.payload?.page;
      if (page) {
        setOpen(false);
        onNavigate(page);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to confirm this AI action.');
    }
  };

  return <>
    {open && <button type="button" aria-label="Close Sonali AI" onClick={() => setOpen(false)} className="fixed inset-0 z-[80] bg-slate-950/20 md:bg-transparent" />}
    <aside aria-label="Sonali AI advisor" className={`fixed bottom-0 right-0 z-[90] flex h-[min(760px,calc(100vh-1rem))] w-full max-w-[440px] flex-col border border-slate-300 bg-white shadow-[-18px_0_48px_rgba(15,23,42,0.18)] transition-transform duration-300 md:bottom-4 md:right-4 md:h-[min(720px,calc(100vh-2rem))] md:rounded-[24px] ${open ? 'translate-x-0' : 'translate-x-[calc(100%+2rem)]'}`}>
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-4 md:rounded-t-[24px]">
        <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-primary)] text-white shadow-sm"><Bot className="h-5 w-5" /></span><div className="min-w-0"><p className="truncate text-sm font-extrabold text-slate-950">Sonali AI advisor</p><p className="truncate text-xs font-medium text-slate-500">Private company advisor for this login</p></div></div>
        <div className="flex items-center gap-2"><span className={`hidden items-center gap-1.5 rounded-full border px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide sm:inline-flex ${configured ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{configured ? 'Local model' : 'Assistant mode'}</span><button type="button" onClick={() => setOpen(false)} className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-slate-900" aria-label="Close Sonali AI"><X className="h-5 w-5" /></button></div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          {!conversationId && !error && <div className="flex h-full min-h-40 items-center justify-center text-xs font-medium text-slate-500"><Loader2 className="mr-2 h-4 w-4 animate-spin" />Opening your private workspace…</div>}
          {conversationId && messages.length === 0 && !error && <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm leading-relaxed text-slate-600"><span className="font-bold text-slate-900">How can I help?</span> Ask for a business summary, a record review, or the right authorised ERP workspace.</div>}
          {messages.map(message => <div key={message.id} className={`flex ${message.role === 'USER' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[90%] rounded-2xl px-3.5 py-3 text-sm leading-relaxed ${message.role === 'USER' ? 'bg-[var(--color-primary)] text-white' : 'border border-slate-200 bg-white text-slate-700'}`}><p className="whitespace-pre-line">{message.content}</p>{message.attachments?.map(attachment => <div key={attachment.id} className={`mt-2 flex items-center gap-1.5 text-[10px] font-bold ${message.role === 'USER' ? 'text-white/90' : 'text-slate-600'}`}><FileText className="h-3.5 w-3.5" />{attachment.originalName} · {attachment.classification.replace(/_/g, ' ')}</div>)}{message.role === 'USER' && !message.id.startsWith('draft-') && <button type="button" onClick={() => rememberMessage(message)} disabled={rememberedMessageIds.has(message.id)} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-2 py-1 text-[10px] font-extrabold text-white transition hover:bg-white/20 disabled:cursor-default disabled:opacity-75">{rememberedMessageIds.has(message.id) ? <BookmarkCheck className="h-3 w-3" /> : <BookmarkPlus className="h-3 w-3" />}{rememberedMessageIds.has(message.id) ? 'Remembered' : 'Remember'}</button>}{message.actions?.map(action => <div key={action.id} className="mt-3"><button type="button" disabled={action.status !== 'PROPOSED'} onClick={() => confirmAction(action)} className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-extrabold text-white disabled:cursor-default disabled:bg-slate-200 disabled:text-slate-600"><Check className="h-3.5 w-3.5" />{action.status === 'PROPOSED' ? action.label : 'Action opened'}</button></div>)}</div></div>)}
          {sending && <div className="flex items-center gap-2 text-xs font-medium text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Sonali AI is preparing a response…</div>}
          <div ref={endRef} />
        </div>
        {error && <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">{error}</p>}
        <div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-[10px] font-medium text-slate-500">Chats clear automatically each day. Use <span className="font-extrabold text-slate-700">Remember</span> on your message to save it for future chats.</p>{attachments.length > 0 && <div className="mb-2 flex flex-wrap gap-1.5">{attachments.map(attachment => <span key={attachment.id} className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-800"><FileText className="h-3 w-3" />{attachment.originalName}<button type="button" onClick={() => setAttachments(current => current.filter(item => item.id !== attachment.id))} aria-label={`Remove ${attachment.originalName}`} className="ml-1 text-emerald-900">×</button></span>)}</div>}<div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">{QUICK_PROMPTS.map(prompt => <button key={prompt} type="button" onClick={event => sendMessage(event, prompt)} disabled={!conversationId || sending || uploading} className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 transition hover:border-emerald-300 hover:text-emerald-800 disabled:opacity-50">{prompt}</button>)}</div><form onSubmit={sendMessage} className="flex gap-2"><label className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-slate-300 px-3 text-slate-600 transition hover:border-emerald-400 hover:text-emerald-700"><Paperclip className="h-4 w-4" /><input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx,.csv,.txt,.eml" onChange={uploadAttachments} className="hidden" disabled={!conversationId || sending || uploading} /></label><input value={input} onChange={event => setInput(event.target.value)} maxLength={4000} placeholder="Ask Sonali AI…" className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none placeholder:text-slate-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /><button type="submit" disabled={!conversationId || sending || uploading || !input.trim()} className="inline-flex items-center justify-center rounded-xl bg-[var(--color-primary)] px-3.5 text-white disabled:cursor-not-allowed disabled:bg-slate-300" aria-label="Send AI request">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}</button></form></div>
      </div>
    </aside>
    {!open && <button type="button" onClick={() => setOpen(true)} className="fixed bottom-5 right-5 z-[70] inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-[0_12px_30px_rgba(15,23,42,0.28)] transition hover:scale-105 hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 md:bottom-7 md:right-7" aria-label="Open Sonali AI advisor"><MessageCircle className="h-6 w-6" /><span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-400" /></button>}
  </>;
}
