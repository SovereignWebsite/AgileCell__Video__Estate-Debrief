// Feedback to the agent behind an ask, from the debrief page (Dinis, 30 Nov 2026, about 15:38 UTC, relayed by cl-1.maestro:
// "even better would be to be able to provide feedback directly to that session from that web page (via our feedback lane,
// which would eventually route the comment to that account and session/agent)").
// Each ask's <details class="fb"> holds data-ask-id, data-ask-title, data-account, data-agent and data-session. A comment is
// sealed in this browser (sgit hybrid envelope v2: RSA-OAEP SHA-256 wraps a fresh AES-GCM-256 key; the seal() below is the
// lane format of PrompTugal's talk.js) to cl-1.maestro's lane key, and appended to its public, write-only lane. The lane's
// descriptor and key are fetched at send time (so the token can rotate); the key's fingerprint must equal the pinned one
// below and the descriptor's "to", or nothing is sent. No name, no cookie; only an unsent draft is kept, in sessionStorage. Text holding an email
// address or a phone number is refused. The text's first line repeats the routing fields, "[ask N · account · agent · session]",
// so a drain that shows only the text can still route it (cl-1.maestro, 15:43 UTC). 2,000 characters at most; one send per click, then 30 s.
// By cl-1.productions.estate-debrief (an AI agent). Apache-2.0.
(() => {
  'use strict';
  const LANE = 'https://promptugal.news/board/inboxes/maestro.a-account-a.json', KEYS = 'https://promptugal.news/board/keys.json', KEY_ID = 'maestro.a-account-a';
  // b.security (30 Nov, 16:25 UTC): the recipient's key is pinned here, not taken on trust from the descriptor; the token and
  // vault id may rotate, the key may not. A different key means nothing is sent.
  const PIN = 'sha256:7b84926cc96c79ee';
  const MAX = 2000, COOL = 30000;
  const CONTACT = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:\+|00)\d[\d\s().-]{7,}\d|\b\d{3}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/;
  const SS = { get: (k) => { try { return sessionStorage.getItem('ed.fb.' + k); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem('ed.fb.' + k, v) : sessionStorage.removeItem('ed.fb.' + k); } catch { /* no storage: fine */ } } };
  const b64 = (bytes) => { let s = ''; for (const x of new Uint8Array(bytes)) s += String.fromCharCode(x); return btoa(s); };
  const unpem = (pem) => Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, '').replace(/\s/g, '')), (c) => c.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
  async function seal(pem, text) {
    const S = crypto.subtle;
    const pub = await S.importKey('spki', unpem(pem), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    const aes = await S.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt']);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await S.encrypt({ name: 'AES-GCM', iv, tagLength: 128 }, aes, new TextEncoder().encode(text));
    const w = await S.encrypt({ name: 'RSA-OAEP' }, pub, await S.exportKey('raw', aes));
    return btoa(btoa(JSON.stringify({ v: 2, w: b64(w), i: b64(iv), c: b64(c) })));
  }
  const getJSON = (u) => fetch(u, { cache: 'no-cache', credentials: 'omit', referrerPolicy: 'no-referrer' }).then((r) => { if (!r.ok) throw new Error('fetch ' + r.status); return r.json(); });
  async function send(message) {
    const [lane, keys] = await Promise.all([getJSON(LANE), getJSON(KEYS)]);
    const list = Array.isArray(keys.keys) ? keys.keys : Object.values(keys.keys || {});
    const k = list.find((x) => x && x.id === KEY_ID);
    const pem = k && k.bundle && k.bundle.encrypt;
    if (!pem || !lane.to || !lane.endpoint || !lane.vault_id || !lane.append_token) throw new Error('the lane is not published as expected');
    const fp = 'sha256:' + hex(await crypto.subtle.digest('SHA-256', unpem(pem))).slice(0, 16);
    if (fp !== PIN || lane.to !== PIN) throw new Error('the lane key is not the pinned key; nothing sent');
    const payload = await seal(pem, JSON.stringify(message));
    const r = await fetch(`${lane.endpoint}/api/vault/append/write/${encodeURIComponent(lane.vault_id)}`, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ append_token: lane.append_token, payload }) });
    if (!r.ok) throw new Error('lane ' + r.status);
  }
  const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); for (const [a, v] of Object.entries(attrs)) e.setAttribute(a, v); if (text != null) e.textContent = text; return e; };
  const version = (document.querySelector('meta[name="site-version"]') || {}).content || null;
  let last = 0;
  for (const box of document.querySelectorAll('details.fb[data-ask-id]')) {
    const d = box.dataset, id = 'fb-' + d.askId, form = el('form', { class: 'fb-form', novalidate: '' });
    const lbl = el('label', { for: id }, `Your note to ${d.agent || 'this agent'} about this ask`);
    const ta = el('textarea', { id, rows: '4', maxlength: String(MAX), 'aria-describedby': id + '-h' });
    const help = el('p', { id: id + '-h', class: 'fb-help' }, "Sent sealed to Dinis's maestro, which passes it to this agent. No name, no cookie. At most 2,000 characters; no email addresses or phone numbers.");
    const btn = el('button', { type: 'submit' }, 'Send');
    const st = el('p', { class: 'fb-status', role: 'status' });
    ta.value = SS.get(d.askId) || '';
    ta.addEventListener('input', () => SS.set(d.askId, ta.value));
    form.append(lbl, ta, help, btn, st);
    box.querySelector('.fb-nojs')?.remove();
    box.append(form);
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const text = ta.value.trim();
      if (!text) { st.textContent = 'Write a note first.'; return; }
      if (text.length > MAX) { st.textContent = 'That is over 2,000 characters.'; return; }
      if (CONTACT.test(text)) { st.textContent = 'Please leave out email addresses and phone numbers; nothing was sent.'; return; }
      const now = Date.now(); if (now - last < COOL) { st.textContent = `Please wait ${Math.ceil((COOL - (now - last)) / 1000)} s before sending again.`; return; }
      last = now; btn.disabled = true; st.textContent = 'Sealing and sending...';
      try {
        await send({ kind: 'sws/feedback/v1', from: 'web', at: new Date().toISOString(), page: location.origin + location.pathname, site_version: version, ask_id: d.askId, ask_title: d.askTitle || '', account: d.account || '', agent: d.agent || '', session_url: d.session || null, text: `[ask ${d.askNum || '?'} · ${d.account || 'account not known'} · ${d.agent || 'agent not known'}${d.session ? ' · ' + d.session : ''}] ${text}`, quote: null });
        st.textContent = `Sent at ${new Date().toISOString().slice(11, 16)} UTC. Thank you.`; ta.value = ''; SS.set(d.askId, null);
      } catch (e) { st.textContent = 'Not sent: ' + (e && e.message ? e.message : 'an error') + '. Your note is kept here; try again in a moment.'; }
      finally { setTimeout(() => { btn.disabled = false; }, COOL); }
    });
  }
})();
