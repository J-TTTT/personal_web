// The public site stays on Pages. Only /api/journal/* runs here.
const ORIGIN = 'https://tangjh-field-journal.561809993.workers.dev';
const WEBSITE = 'https://tangjh-jt.cv';
const deskPath = '/api/journal/desk#journal';
const PREFIX = '/api/journal/';
const OWNER = 98725770; // J-TTTT, checked against the authenticated GitHub user.
const SESSION = '__Host-journal';
const FLOW = '__Host-journal-flow';
const HOURS = 12;
const lifetime = HOURS * 3600;
const security = {
  'Cache-Control':'private, no-store, max-age=0', 'Vary':'Cookie',
  'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff',
  'X-Frame-Options':'DENY', 'Cross-Origin-Resource-Policy':'same-origin',
  'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action https://github.com"
};
const json = (payload,status=200) => Response.json(payload,{status,headers:security});
const fail = (error,status) => json({error},status);
const now = () => Math.floor(Date.now()/1000);
const base64url = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)))
  .replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const random = () => base64url(crypto.getRandomValues(new Uint8Array(32)));
const digest = async text => base64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
function readCookie(req,name) {
  const entry = (req.headers.get('Cookie') || '').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='));
  return entry?.slice(name.length+1) || '';
}
function cookie(name,value,seconds) {
  return name+'='+value+'; Max-Age='+seconds+'; Path=/; Secure; HttpOnly; SameSite=Lax';
}
function redirect(location,...cookies) {
  const headers = new Headers({...security,location});
  for (const value of cookies) headers.append('Set-Cookie',value);
  return new Response(null,{status:303,headers});
}
function finish(reason,...cookies) {
  const url = new URL(reason ? '/#journal' : deskPath,reason ? WEBSITE : ORIGIN);
  if (reason) url.searchParams.set('journalAuth',reason);
  return redirect(url.href,cookie(FLOW,'',0),...cookies);
}
const appURL = ORIGIN+PREFIX+'registered';
const callbackURL = ORIGIN+PREFIX+'callback';
const githubHeaders = {Accept:'application/json','User-Agent':'tangjh-journal'};
async function github(url,options={}) {
  // Do not forward credentials to redirects. Handle 3xx as a failed response.
  const result = await fetch(url, { ...options, headers:{...githubHeaders,...options.headers},
    redirect:'manual', signal:AbortSignal.timeout(12000) });
  if (!result.ok) {
    // Keep provider bodies, request URLs and credentials out of errors and logs.
    const err = new Error('GitHub unavailable');
    err.status = result.status;
    err.throttled = result.status === 429 || result.headers.get('x-ratelimit-remaining') === '0';
    throw err;
  }
  return result.json();
}

// A failed exchange must not strand the owner on the public reader page.
// A short-lived registration code can be retried in the same tab. Never
// interpolate the code, the provider's message, or a request URL into HTML.
function authFailure(step,err) {
  const setup = step === 'registered';
  const status = Number.isInteger(err?.status) ? 'HTTP '+err.status :
    ({TypeError:'请求创建失败',SyntaxError:'响应格式异常',TimeoutError:'请求超时',AbortError:'请求中断'})[err?.name] || '连接未完成';
  const reason = err?.throttled ? 'GitHub 暂时限制了请求频率，请稍后再试。'
    : '日志服务暂时未能完成与 GitHub 的连接。';
  const next = setup ? '请在当前标签页刷新重试，无需再次创建应用。请勿分享本页网址。'
    : '应用已经连接，可以重新登录。';
  const nonce = random();
  return new Response(`<!doctype html><html lang="zh-Hans"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>星际日志 · 连接未完成</title>
<style nonce="${nonce}">body{color:#ecf6ff;background:#050e20;font:16px/1.8 system-ui,sans-serif;max-width:36rem;margin:15vh auto;padding:2rem;border-top:2px solid #81ecff}a,small{color:#81ecff}h1{font-size:1.6rem}</style>
<small>07　/　FIELD JOURNAL　·　${status}</small>
<h1>${setup?'GitHub 应用尚未连接':'站长登录尚未完成'}</h1>
<p>${reason}</p><p>${next}</p>
${setup?'':'<p><a href="'+PREFIX+'login">重新登录</a></p>'}
<a href="${WEBSITE}/#journal">返回星际日志</a></html>`,{
    status:503,headers:{...security,'Content-Type':'text/html; charset=utf-8',
      'Content-Security-Policy':security['Content-Security-Policy']+"; style-src 'nonce-"+nonce+"'"}
  });
}

// Register a private, permissionless GitHub App once. Its OAuth credentials
// travel only from GitHub to the object. Discard the PEM and webhook secret.
async function startAuth(client) {
  const verifier = random();
  const step = client ? 'callback' : 'registered';
  const state = await digest(step+':'+verifier);
  const flowCookie = cookie(FLOW,verifier,client ? 600 : 3600);
  if (!client) {
    const manifest = {
      name:'Tangjh Field Journal '+random().slice(0,6), url:WEBSITE,
      description:'仅用于星际日志的站长登录。', public:false,
      redirect_url:appURL,callback_urls:[callbackURL],hook_attributes:{url:ORIGIN+PREFIX+'events',active:false},
      default_permissions:{},default_events:[]
    };
    const styleNonce=random();
    const form = `<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>星际日志 · 站长首次设置</title>
<style nonce="${styleNonce}">body{background:radial-gradient(ellipse at top right,#10304c,transparent 70%) #040c1b;color:#e3eefb;font:16px/1.85 system-ui,sans-serif;max-width:38rem;margin:15vh auto;padding:2rem;border-top:2px solid #7aeaff}a,small{color:#87e7ff}button{background:#87e7ff;color:#04162a;font:inherit;font-weight:bold;padding:.5em 1.2em;border:0;cursor:pointer}h1{font-size:1.65rem}</style>
<small>07　/　FIELD JOURNAL</small><h1>连接站长 GitHub 账号</h1>
<p>仅限网站所有者 J-TTTT 首次设置。请用该账号创建私有登录应用，无需授予仓库读写权限。</p>
<form method="post" action="https://github.com/settings/apps/new?state=${state}">
<input type="hidden" name="manifest" value='${JSON.stringify(manifest)}'><button>前往 GitHub 创建登录应用</button></form>
<p><a href="https://tangjh-jt.cv/#journal">返回星际日志</a></p></html>`;
    return new Response(form,{headers:{...security,'Content-Security-Policy':security['Content-Security-Policy']+"; style-src 'nonce-"+styleNonce+"'","Content-Type":"text/html; charset=utf-8","Set-Cookie":flowCookie}});
  }
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({client_id:client.id, redirect_uri:callbackURL, state,
    code_challenge:await digest(verifier), code_challenge_method:'S256', allow_signup:'false'});
  return redirect(url.href,flowCookie);
}
async function checkCallback(request,url,step) {
  const verifier = readCookie(request,FLOW);
  const code = url.searchParams.get('code');
  if (!/^[\w-]{43}$/.test(verifier) || !code || code.length>512 ||
      url.searchParams.get('state') !== await digest(step+':'+verifier)) return null;
  return {code,verifier};
}

const validID = id => typeof id === 'string' && /^post-\d{1,10}-\d{1,10}-\d{1,10}$/.test(id);
const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
function clean(item,publicPost) {
  if (!item || !validID(item.id)) return null;
  const {id,title,period,tag,detail} = item;
  if (![title,period,tag,detail].every(v=>typeof v==='string') ||
      title.length>140 || tag.length>30 || detail.length>100000 ||
      (period && !validDate(period)) || (publicPost && !(title.trim() && period && detail.trim()))) return null;
  return {id,title,tag,period,detail};
}

export class JournalStore {
  constructor(ctx) {
    this.db = ctx.storage.sql;
    this.storage = ctx.storage;
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS auth (k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, expires INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS posts (id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS drafts (id TEXT PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS meta (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL);
      INSERT OR IGNORE INTO meta VALUES(1,0);
    `);
  }
  first(sql,...args) { return this.db.exec(sql,...args).toArray()[0]; }
  client() {
    const row = this.first("SELECT v FROM auth WHERE k='github'");
    return row && JSON.parse(row.v);
  }
  async authorize(req,url,step) {
    const flow = await checkCallback(req,url,step);
    if (!flow) return finish('cancelled');
    try {
      if (step === 'registered') {
        if (this.client()) return redirect(PREFIX+'login');
        const app = await github('https://api.github.com/app-manifests/'+encodeURIComponent(flow.code)+'/conversions',{
          method:'POST',body:'',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10'}
        });
        if (app.owner?.id !== OWNER || !app.client_id || !app.client_secret) return finish('denied');
        const client = {id:app.client_id, secret:app.client_secret};
        this.db.exec("INSERT OR IGNORE INTO auth VALUES('github',?)",JSON.stringify(client));
        return startAuth(this.client());
      }
      const client = this.client();
      if (!client) return finish('unavailable');
      const token = await github('https://github.com/login/oauth/access_token',{
        method:'POST',body:new URLSearchParams({client_id:client.id,client_secret:client.secret,
          redirect_uri:callbackURL,code:flow.code,code_verifier:flow.verifier})
      });
      if (!token.access_token) return finish('cancelled');
      const who = await github('https://api.github.com/user',{headers:{Authorization:'Bearer '+token.access_token}});
      if (who.id !== OWNER) return finish('denied');
      const value = random(), hash = await digest(value);
      const previous = await digest(readCookie(req,SESSION));
      this.db.exec('DELETE FROM sessions WHERE expires<=? OR hash=?',now(),previous);
      this.db.exec('INSERT INTO sessions VALUES(?,?)',hash,now()+lifetime);
      return finish('',cookie(SESSION,value,lifetime));
    } catch (err) { return authFailure(step,err); }
  }
  posts() {
    return this.db.exec('SELECT body FROM posts ORDER BY rowid DESC').toArray().map(x=>JSON.parse(x.body));
  }
  revision() { return this.first('SELECT revision FROM meta WHERE id=1').revision; }
  privateDesk(expires) {
    return {owner:true,expires,revision:this.revision(),posts:this.posts(),
      drafts:this.db.exec('SELECT body FROM drafts ORDER BY rowid DESC').toArray().map(x=>JSON.parse(x.body))};
  }
  change(op,data) {
    if (!data || data.revision!==this.revision()) return fail('stale',409);
    const id = data.id;
    if (op === 'publish' || op === 'draft') {
      const item = clean(data.item,op==='publish');
      if (!item) return fail('invalid',400);
      if (op === 'publish') {
        this.db.exec('INSERT OR REPLACE INTO posts VALUES(?,?)',item.id,JSON.stringify(item));
        this.db.exec('DELETE FROM drafts WHERE id=?',item.id);
      } else this.db.exec('INSERT OR REPLACE INTO drafts VALUES(?,?)',item.id,JSON.stringify(item));
    } else if (op === 'import') {
      if (!Array.isArray(data.items) || !data.items.length || data.items.length>150) return fail('invalid',400);
      const items = data.items.map(item=>clean(item,false));
      if (items.some(item=>!item)) return fail('invalid',400);
      for (const item of items) {
        const existing = this.first('SELECT body FROM drafts WHERE id=? UNION SELECT body FROM posts WHERE id=?',item.id,item.id);
        if (existing) continue;
        this.db.exec('INSERT INTO drafts VALUES(?,?)',item.id,JSON.stringify(item));
      }
    } else if (op === 'drop' && validID(id)) {
      this.db.exec('DELETE FROM drafts WHERE id=?',id);
    } else if (op === 'withdraw' && validID(id)) {
      const post = this.first('SELECT body FROM posts WHERE id=?',id);
      if (!post) return fail('missing',404);
      this.db.exec('INSERT OR IGNORE INTO drafts VALUES(?,?)',id,post.body);
      this.db.exec('DELETE FROM posts WHERE id=?',id);
    } else return fail('invalid',400);
    this.db.exec('UPDATE meta SET revision=revision+1 WHERE id=1');
    return json({revision:this.revision()});
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith(PREFIX)) return fail('missing',404);
    const op = url.pathname.slice(PREFIX.length);
    const get = request.method==='GET';
    if (get && op==='posts') {
      const response=json({posts:this.posts()});
      response.headers.set('Access-Control-Allow-Origin', WEBSITE);
      response.headers.set('Cross-Origin-Resource-Policy','cross-origin');
      response.headers.set('Cache-Control','no-store');
      return response;
    }

    if (get && op==='setup' && !this.client()) return startAuth(null);
    if (get && (op==='registered' || op==='callback')) return this.authorize(request,url,op);
    if (!get && (request.method!=='POST' || request.headers.get('Origin')!==ORIGIN ||
        request.headers.get('Content-Type')?.split(';')[0]!=='application/json')) return fail('forbidden',403);
    const session = readCookie(request,SESSION);
    const hash = session && await digest(session);
    const active = () => hash && this.first('SELECT expires FROM sessions WHERE hash=? AND expires>?',hash,now());
    if (!get && op==='logout') {
      if (hash) this.db.exec('DELETE FROM sessions WHERE hash=?',hash);
      const response = json({owner:false});
      response.headers.set('Set-Cookie',cookie(SESSION,'',0));
      return response;
    }
    const auth = active();
    if (get && op==='login') {
      if (auth) return redirect(deskPath);
      if (!this.client()) return redirect(PREFIX+'setup');
      return startAuth(this.client());
    }
    if (get && op==='desk') return auth ? json({owner:true}) : redirect(PREFIX+'login');
    if (get && op==='me') return json(auth ? this.privateDesk(auth.expires) : {owner:false});
    if (!auth) return fail('unauthorized',401);
    if (get) return fail('missing',404);
    if (Number(request.headers.get('Content-Length'))>1500000) return fail('size',413);
    const body = await request.text();
    if (body.length>1500000) return fail('size',413);
    let data;
    try { data=JSON.parse(body); } catch { return fail('invalid',400); }
    // Recheck after reading the body. Save, publish and revision bumps are atomic.
    return this.storage.transactionSync(()=>active() ? this.change(op,data) : fail('unauthorized',401));
  }
}

export function gateway(deskHTML) {
  return {async fetch(request,env) {
    try {
      const id = env.JOURNAL.idFromName('personal-site');
      const response=await env.JOURNAL.get(id).fetch(request);
      if (new URL(request.url).pathname!==PREFIX+'desk' || !response.ok || request.method!=='GET') return response;
      const nonce=random();
      return new Response(deskHTML.replaceAll('__NONCE__',nonce),{headers:{
        ...security,'Content-Type':'text/html; charset=utf-8',
        'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; img-src https://tangjh-jt.cv; style-src 'nonce-"+nonce+"'; script-src 'nonce-"+nonce+"'"
      }});
    } catch { return fail('unavailable',503); }
  }};
}
