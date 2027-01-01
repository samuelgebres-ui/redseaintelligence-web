import {DurableObject} from 'cloudflare:workers';
import {assistant} from './assistant.mjs';

// One coordination key per UTC day, shared by both domains and all locations.
// Only a cumulative reservation is persisted. No prompts or identifying data.
export class AssistantBudget extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS budget (id INTEGER PRIMARY KEY, spent INTEGER NOT NULL)');
  }
  reserve(cost) {
    const limit=10000;
    if(!Number.isSafeInteger(cost)||cost<1||cost>limit)return false;
    // Single conditional write. Concurrent requests cannot reserve the same balance.
    return this.sql.exec(
      'INSERT INTO budget(id,spent) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET spent=spent+excluded.spent WHERE spent+excluded.spent<=? RETURNING spent',
      cost,limit
    ).toArray().length===1;
  }
}
// Only fixed public telemetry paths can reach the Git mirror.
const allowed = /^\/data\/v1\/(?:live\/(?:(?:ships-live|flights-live|live-signals|kinetic-events-90d)\.geojson|(?:weather-marine|rapid-wire|cisa-kev-infra|global-strikes-90d|global-claims-90d)\.json)|frontlines-et\/(?:latest|meta|events|strikes|control|changes|actors|alliances|sources|unverified-reports)\.json|events\/ucdp-43-(?:events\.geojson|rollups\.json))$/;
export default {fetch:deliver};
async function deliver(request, env, ctx) {
    const {pathname, origin} = new URL(request.url);
    if(pathname==='/api/v1/assistant')return assistant(request,env,r=>deliver(r,env,ctx));
    const fallback = async (reason='static') => {
      const result=await env.ASSETS.fetch(request);
      if (!allowed.test(pathname)) return result;
      const response=new Response(result.body,result);
      response.headers.set('X-Snapshot-Origin','bundle-'+reason);
      return response;
    };
    if (!allowed.test(pathname) || !['HEAD','GET'].includes(request.method)) return fallback();
    const key = new Request(origin + '/__sync_cache_v2' + pathname);
    const cache = caches.default;
    const send = r => request.method === 'HEAD' ? new Response(null, r) : r;
    try {
      const saved = await cache.match(key);
      if (saved) return send(saved);
      const raw = await fetch('https://raw.githubusercontent.com/samuelgebres-ui/redseaintelligence-web/main'+pathname,
        {redirect:'manual',signal:AbortSignal.timeout(4500)});
      if (!raw.ok) return fallback(raw.status);
      const body = await raw.text();
      const value = JSON.parse(body);
      if (pathname.includes('/live/') && !pathname.includes('global-') && !pathname.includes('kinetic-events-90d')) {
        const time = Date.parse(value.generated_at);
        if (!(time > 0 && time <= Date.now()) || (value.mode && value.mode !== 'live')) return fallback();
        if (Date.now()-time > 1200000) {
          const bundled = await fallback();
          if (request.method === 'GET' && bundled.ok && Date.parse((await bundled.clone().json()).generated_at)>time) return bundled;
        }
      } else if (!value || typeof value !== 'object') return fallback();
      const result = new Response(body,{headers:{
        'Content-Type':'application/json; charset=utf-8','Cache-Control':'public, max-age=60',
        'X-Content-Type-Options':'nosniff','X-Snapshot-Origin':'main'
      }});
      ctx.waitUntil(cache.put(key,result.clone()));
      return send(result);
    } catch (error) {
      return fallback(error.name);
    }
}
