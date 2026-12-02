/* Dreidel Dash - two-iPad link. Supabase Realtime broadcast channel per room code (no database, no login). */
(function (root) {
  'use strict';
  let client = null, ch = null, onMsg = null, onState = null, code = '';
  function loadLib() {
    return new Promise((res, rej) => {
      if (root.supabase && root.supabase.createClient) return res();
      const s = document.createElement('script'); s.src = 'js/supabase.js';
      s.onload = () => res(); s.onerror = () => rej(new Error('lib')); document.head.appendChild(s);
    });
  }
  const Net = {
    code() { return code; },
    async open(c, msgCb, stateCb) {
      Net.close();
      code = c; onMsg = msgCb; onState = stateCb;
      await loadLib();
      const cfg = root.DD_CONFIG;
      client = root.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, { realtime: { params: { eventsPerSecond: 40 } }, auth: { persistSession: false, autoRefreshToken: false } });
      ch = client.channel('dd-' + c, { config: { broadcast: { self: false, ack: false } } });
      ch.on('broadcast', { event: 'm' }, (e) => { if (onMsg && e && e.payload) onMsg(e.payload); });
      ch.subscribe((st) => { if (onState) onState(st); });
    },
    send(obj) { if (ch) { try { ch.send({ type: 'broadcast', event: 'm', payload: obj }); } catch (_) {} } },
    close() {
      try { if (ch) ch.unsubscribe(); if (client) client.removeAllChannels(); } catch (_) {}
      ch = null; client = null; onMsg = null; onState = null; code = '';
    }
  };
  root.Net = Net;
})(window);
