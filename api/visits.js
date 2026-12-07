/* Math Defenders: visitor numbers for stats.html, read from Vercel Web Analytics.
   Needs the VERCEL_ANALYTICS_TOKEN environment variable, set in the Vercel project (never in the code).
   Only totals leave this function: page views and visitors, per day, and by device and operating system.
   GET /api/visits                    -> JSON for stats.html
   GET /api/visits?badge=visitors     -> shields.io badge (also badge=pageviews)
   GET /api/visits?snapshot=1         -> same, plus yesterday's full-day device / OS split. Your Supabase
                                         database fetches this twice a day and keeps it forever
                                         (supabase/update-2026-12-visits.sql), past Vercel's 30-day window.
   Cached at Vercel's edge for 10 minutes, so the Analytics API is called at most a few times an hour. */
const API = 'https://api.vercel.com/v1/query/web-analytics/visits/';
const PROJECT = 'prj_M8bQyyeZKzg4dydkw2ZgQ9FrLi80';   // mathdefenders (IDs are not secret)
const TEAM = 'team_ejsbaidtTICcQowW7TQUw5AR';       // prasencoders-3133
const DAYS = 30;

async function ask(kind, params, token, team) {
  const u = new URL(API + kind);
  u.searchParams.set('projectId', PROJECT);
  if (team) u.searchParams.set('teamId', TEAM);
  for (const k of Object.keys(params)) u.searchParams.set(k, params[k]);
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const r = await fetch(u, { headers: { Authorization: 'Bearer ' + token }, signal: ctrl.signal });
    if (!r.ok) {
      const e = new Error('Vercel API ' + r.status); e.status = r.status;
      try { const j = await r.json(); const x = j.error || j; e.detail = String((x.code || '') + ': ' + (x.message || '') + (x.invalidToken ? ' (token not recognized)' : '')).slice(0, 200); } catch (_) { }
      throw e;
    }
    return await r.json();
  } finally { clearTimeout(timer); }
}

const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
function rows(res, dim) {
  const list = Array.isArray(res && res.data) ? res.data : [];
  return list.map(x => ({ name: String(x[dim] == null || x[dim] === '' ? 'Unknown' : x[dim]), visitors: num(x.visitors), pageviews: num(x.pageviews) }));
}

async function collect(token, snapshot) {
  const until = new Date();
  const since = new Date(Date.UTC(until.getUTCFullYear(), until.getUTCMonth(), until.getUTCDate() - (DAYS - 1)));
  const win = { since: since.toISOString(), until: until.toISOString(), filter: "environment eq 'production'" };
  const dayEnd = new Date(Date.UTC(until.getUTCFullYear(), until.getUTCMonth(), until.getUTCDate()));
  const dayStart = new Date(dayEnd - 864e5);   // yesterday, a full UTC day
  const yWin = { since: dayStart.toISOString(), until: dayEnd.toISOString(), filter: win.filter };
  const run = team => Promise.all([
    ask('count', {}, token, team),
    ask('aggregate', Object.assign({ by: 'day' }, win), token, team),
    ask('aggregate', Object.assign({ by: 'deviceType', limit: '5' }, win), token, team),
    ask('aggregate', Object.assign({ by: 'osName', limit: '6' }, win), token, team)
  ].concat(snapshot ? [
    ask('aggregate', Object.assign({ by: 'deviceType', limit: '8' }, yWin), token, team),
    ask('aggregate', Object.assign({ by: 'osName', limit: '10' }, yWin), token, team)
  ] : []));
  let out;
  try { out = await run(true); }
  catch (e) {
    if (e.status !== 403 && e.status !== 404) throw e;
    try { out = await run(false); }   // personal-account projects take no team
    catch (e2) {
      let lookup = '?';   // can this token see the project at all? (tells a token-scope problem from a plan limit)
      try {
        const r = await fetch('https://api.vercel.com/v9/projects/' + PROJECT + '?teamId=' + TEAM, { headers: { Authorization: 'Bearer ' + token } });
        lookup = String(r.status);
        if (!r.ok) { const j = await r.json().catch(() => ({})); if (j.error && j.error.invalidToken) lookup += ' (token not recognized)'; }
      } catch (_) { }
      e2.detail = 'with team: ' + (e.detail || e.status) + ' | without team: ' + (e2.detail || e2.status) + ' | project lookup: ' + lookup;
      throw e2;
    }
  }
  const [count, daily, devices, os, yDevices, yOs] = out;
  const total = (count && count.data) || {};
  const result = {
    available: true,
    total: { visitors: num(total.visitors), pageviews: num(total.pageviews) },
    window_days: DAYS,
    daily: (Array.isArray(daily.data) ? daily.data : []).map(x => ({ day: String(x.timestamp || x.day || '').slice(0, 10), visitors: num(x.visitors), pageviews: num(x.pageviews) })).filter(x => x.day),
    devices: rows(devices, 'deviceType'),
    os: rows(os, 'osName'),
    as_of: new Date().toISOString()
  };
  if (snapshot) result.yesterday = { day: dayStart.toISOString().slice(0, 10), devices: rows(yDevices, 'deviceType'), os: rows(yOs, 'osName') };
  return result;
}

module.exports = async (req, res) => {
  const badge = String((req.query && req.query.badge) || '');
  const token = String(process.env.VERCEL_ANALYTICS_TOKEN || '').trim();
  let body, ok = false;
  if (!token) body = { available: false, reason: 'not_connected' };
  else {
    try { body = await collect(token, !!(req.query && req.query.snapshot)); ok = true; }
    catch (e) { body = { available: false, reason: 'error', status: e.status || null, detail: e.detail || null }; }
  }
  if (badge) {
    const which = badge === 'pageviews' ? 'pageviews' : 'visitors';
    body = { schemaVersion: 1, label: which === 'pageviews' ? 'page views' : 'visitors', labelColor: '1E293B',
      message: ok ? body.total[which].toLocaleString('en-US') : 'unavailable', color: ok ? 'D4A72C' : 'lightgrey' };
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', !ok ? 's-maxage=60' : (req.query && req.query.snapshot) ? 's-maxage=300' : 's-maxage=600, stale-while-revalidate=1800');
  res.statusCode = 200;
  res.end(JSON.stringify(body));
};
