/* Math Defenders: live numbers for the README badges (shields.io "endpoint" format).
   https://img.shields.io/endpoint?url=https://mathdefenders.vercel.app/api/badge?m=games
   Reads the same public, anonymous totals as stats.html. Cached for 5 minutes. */
const URL_ = 'https://ecudbxwgymaelovomnss.supabase.co';
const KEY = 'sb_publishable_VR-qUNt7pFlTMk6McuYdfA_UElP6Pph';   // public key, same one the game uses
const LABELS = { games: 'games played', answers: 'math problems answered', correct: 'answered correctly', waves: 'waves defended', classes: 'teacher classes' };

module.exports = async (req, res) => {
  const m = String((req.query && req.query.m) || 'games');
  const what = Object.prototype.hasOwnProperty.call(LABELS, m) ? m : 'games';
  const body = { schemaVersion: 1, label: LABELS[what], message: 'unavailable', color: 'lightgrey', labelColor: '1E293B' };
  try {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(URL_ + '/rest/v1/rpc/md_public_stats', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + KEY },
      body: '{}'
    });
    clearTimeout(timer);
    if (r.ok) {
      const s = await r.json();
      const v = Number(s && s[what]);
      if (Number.isFinite(v)) { body.message = v.toLocaleString('en-US'); body.color = 'D4A72C'; }
    }
  } catch (e) { /* show "unavailable" */ }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', body.color === 'lightgrey' ? 's-maxage=60' : 's-maxage=300, stale-while-revalidate=900');
  res.statusCode = 200;
  res.end(JSON.stringify(body));
};
