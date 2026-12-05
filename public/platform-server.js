/* Platform adapter for the hosted (server) version. */
(function () {
  'use strict';
  async function j(url, body) {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body || {}) });
    let data = null; try { data = await r.json(); } catch (e) { /* empty */ }
    if (!r.ok) { const e = new Error((data && data.error) || ('Error ' + r.status)); e.status = r.status; throw e; }
    return data;
  }
  // Phone photos are 3-8 MB: make them about 300 KB before sending, so uploads take seconds, not minutes.
  function shrinkImage(file) {
    if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type || '') || file.size < 600 * 1024) return Promise.resolve(file);
    return new Promise((res) => {
      const img = new Image(); const u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, 1400 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(b => res(b && b.size < file.size ? new File([b], String(file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' }) : file), 'image/jpeg', 0.75);
      };
      img.onerror = () => { URL.revokeObjectURL(u); res(file); };
      img.src = u;
    });
  }
  window.Platform = {
    mode: 'server',
    async init() { const r = await fetch('/api/status', { credentials: 'same-origin' }); const s = await r.json(); this.aiEnabled = s.ai; this.aiProvider = s.aiProvider; return s; },
    async call(fn, args) { const r = await j('/api/call/' + fn, args); return r.data; },
    login: (username, password) => j('/api/login', { username, password }),
    logout: () => j('/api/logout'),
    setup: (name, username, password) => j('/api/setup', { name, username, password }),
    changePassword: (oldPassword, newPassword) => j('/api/password', { oldPassword, newPassword }),
    async upload(file) {
      file = await shrinkImage(file);
      if (file.size > 5 * 1024 * 1024) throw new Error(t('The file is too big (max 5 MB). Put a video on Telegram, YouTube or Google Drive and paste the link in your answer.'));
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
