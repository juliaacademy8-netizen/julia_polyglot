/* Platform adapter for the hosted (server) version. */
(function () {
  'use strict';
  async function j(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body || {}) });
    let data = null; try { data = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { const e = new Error((data && data.error) || ('Error ' + r.status)); e.status = r.status; throw e; }
    return data;
  }
  window.Platform = {
    mode: 'server',
    async init() { const r = await fetch('/api/status', { credentials: 'same-origin' }); const s = await r.json(); this.aiEnabled = s.ai; return s; },
    async call(fn, args) { const r = await j('/api/call/' + fn, args); return r.data; },
    login: (username, password) => j('/api/login', { username, password }),
    logout: () => j('/api/logout'),
    setup: (name, username, password) => j('/api/setup', { name, username, password }),
    changePassword: (oldPassword, newPassword) => j('/api/password', { oldPassword, newPassword }),
    async upload(file) {
      const fd = new FormData(); fd.append('file', file);
      const r = await fetch('/api/upload', { method: 'POST', body: fd, credentials: 'same-origin' });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Upload failed'); return d;
    },
    async save(filename, data, mime) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    },
    canUploadType() { return true; },
    loginUrl() { return location.origin; }
  };
})();
