import {project,visibleDoc,preferences,safeTransition,sharing,linkPage} from "./visibility.mjs";
import { pagesClient } from "./pages.mjs";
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
  return result.status===204 ? null : result.json();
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

const RETURN_PAGES = '__Host-journal-pages';
const pagesURL = ORIGIN+PREFIX+'pages-setup';
function pagesScreen(title,body,flow) {
  const nonce=random();
  const headers={...security,"Content-Type":"text/html; charset=utf-8",
    "Content-Security-Policy":security["Content-Security-Policy"]+"; style-src 'nonce-"+nonce+"'"};
  if (flow) headers["Set-Cookie"]=cookie(FLOW,flow,3600);
  return new Response(`<!doctype html><html lang="zh-Hans"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>星图手记 · 自动发布</title>
<style nonce="${nonce}">body{background:radial-gradient(ellipse at top right,#10304c,transparent 70%) #040c1b;color:#e3eefb;font:16px/1.85 system-ui,sans-serif;max-width:38rem;margin:14vh auto;padding:2rem;border-top:2px solid #7aeaff}a,small{color:#87e7ff}button{background:#87e7ff;color:#04162a;font:inherit;font-weight:bold;padding:.5em 1.2em;border:0;cursor:pointer}h1{font-size:1.65rem}</style>
<small>ATLAS　/　GITHUB PAGES</small><h1>${title}</h1>${body}
<p><a href="${deskPath}">返回站长后台</a></p></html>`,{headers});
}
async function pagesForm() {
  const verifier=random();
  const state=await digest("pages-registered:"+verifier);
  const manifest={
    name:"Tangjh Pages "+random().replace(/\W|_/g,"").slice(0,8),url:WEBSITE,public:false,
    description:"通知 personal_web 重新生成公开页面。只安装到该仓库。",
    redirect_url:ORIGIN+PREFIX+"pages-registered",setup_url:ORIGIN+PREFIX+"pages-installed",
    hook_attributes:{url:ORIGIN+PREFIX+"events",active:false},
    default_permissions:{actions:"write"},default_events:[]
  };
  return pagesScreen("连接自动发布",`<p>用 J-TTTT 创建一个私有应用。安装时请选 <strong>Only select repositories</strong>，只勾选 <strong>J-TTTT/personal_web</strong>，然后点 Install。</p>
<p>只请求 Actions 写入权限和 GitHub 必需的元数据读取权限。无需复制密钥。保存草稿不会通知 GitHub。</p>
<form method="post" action="https://github.com/settings/apps/new?state=${state}">
<input type="hidden" name="manifest" value='${JSON.stringify(manifest)}'><button>前往 GitHub 创建发布应用</button></form>`,verifier);
}

const validID = id => typeof id === 'string' && /^post-\d{1,10}-\d{1,10}-\d{1,10}$/.test(id);
const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
function clean(item,publicPost) {
  if (!item || !validID(item.id)) return null;
  const {id,title,period,tag,detail} = item;
  if (![title,period,tag,detail].every(v=>typeof v==='string') ||
      title.length>140 || tag.length>30 || detail.length>100000 ||
      (period && !validDate(period)) || (publicPost && !(title.trim() && period && detail.trim()))) return null;
  const result={id,title,tag,period,detail};
  for (const [field,max] of Object.entries({titleEn:140,tagEn:30,detailEn:100000})) {
    if (item[field]===undefined) continue;
    if (typeof item[field]!=="string" || item[field].length>max) return null;
    result[field]=item[field];
  }
  return preferences(result,item) ? result : null;
}

// An independent pair of snapshots per section. Draft writes never touch
// the public snapshot. The existing journal retains its own revision history.
const sections = new Map(Object.entries({
  profile:"", education:"education", honors:"honor", research:"topic", "research-log":"study", work:"work",
  projects:"project", social:"social", hobbies:"interest", journal:""
}));
const photoKey = id => typeof id==="string" && /^img-[\w-]{43}$/.test(id);
const linked = value => {
  if (!value) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && /^https:\/\//i.test(value);
  } catch { return false; }
};
function normalizeSection(key,raw,publishing,existing) {
  if (!raw || typeof raw!=="object") return null;
  let valid = true;
  const images = new Map();
  function fields(source,limits) {
    const result={};
    for (const [name,max] of Object.entries(limits)) {
      const value=source?.[name] ?? "";
      if (typeof value!=="string" || value.length>max) valid=false;
      else result[name]=value;
    }
    return result;
  }
  function optional(target,source,limits) {
    const supplied=Object.entries(limits).filter(([name])=>source?.[name]!==undefined);
    Object.assign(target,fields(source,Object.fromEntries(supplied)));
  }
  function photo(value) {
    if (!value) return "";
    if (photoKey(value) && existing.has(value)) return value;
    if (typeof value==="string" && value.length<240000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value)) {
      try {
        const bytes=atob(value.split(",")[1]);
        if (bytes.startsWith("RIFF") && bytes.slice(8,15)==="WEBPVP8") {
          const id="img-"+random();
          images.set(id,value.split(",")[1]);
          return id;
        }
      } catch {}
    }
    valid=false;
    return "";
  }
  const doc=fields(raw,{label:20,intro:600});
  optional(doc,raw,{labelEn:80,introEn:1500});
  if (raw.visibility!==undefined) {
    if (!["public","private"].includes(raw.visibility)) return null;
    doc.visibility=raw.visibility;
  }
  if (publishing && !doc.label?.trim()) return null;
  if (key==="profile") {
    Object.assign(doc,fields(raw,{brand:40,name:80,role:160,location:100,bio:20000,email:254,url:1500,linkText:60}));
    optional(doc,raw,{nameEn:100,roleEn:250,locationEn:160,bioEn:30000,brandEn:80,linkTextEn:80,
      scholar:1500,github:1500,orcid:1500,cv:1500});
    if (![doc.scholar,doc.github,doc.orcid,doc.cv].every(linked)) return null;
    doc.image=photo(raw.image);
    if (publishing && (!doc.brand?.trim() || (doc.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(doc.email)))) return null;
    if (!linked(doc.url)) return null;
  } else if (sections.get(key)) {
    if (!Array.isArray(raw.entries) || raw.entries.length>200) return null;
    doc.entries=[];
    const ids=new Set();
    for (const row of raw.entries) {
      const item=fields(row,{id:100,title:180,summary:1500,detail:60000,period:90,track:20,url:1500,linkText:60});
      optional(item,row,{titleEn:400,periodEn:120,summaryEn:2600,detailEn:60000,linkTextEn:80});
      if (!preferences(item,row,key==="research-log")) return null;
      if (key==="honors" && row.educationId) {
        if (typeof row.educationId!=="string" || !/^[a-z0-9][a-z0-9_-]{0,99}$/i.test(row.educationId)) return null;
        item.educationId=row.educationId;
      }
      if (key==="research-log") {
        optional(item,row,{status:30,category:16,venue:180,venueEn:180,authors:2500,authorsEn:2500,
          highlight:140,highlightEn:140,paper:1500,code:1500,bibtex:1500,aliases:400});
        if (!["","manuscript","submitted","review","rebuttal","accepted","published","preprint","completed","unknown"].includes(item.status||"") ||
            !["","publication","patent","thesis"].includes(item.category||"")) return null;
        if (publishing && !item.visibility && ["manuscript","review","submitted","rebuttal","unknown"].includes(item.status)) item.visibility="private";
      }
      if (key==="projects") {
        optional(item,row,{group:12,contribution:5000,contributionEn:8000,result:5000,resultEn:8000,demo:1500,code:1500,video:1500});
        if (!["","selected","earlier"].includes(item.group||"")) return null;
      }
      if (![item.paper,item.code,item.bibtex,item.video,item.demo].every(linked)) return null;
      if (!valid || !/^[a-z0-9][a-z0-9_-]*$/i.test(item.id) || ids.has(item.id) ||
          !["","ai","vision","embodied","neuro"].includes(item.track) ||
          !linked(item.url) || (publishing && !item.title.trim())) return null;
      ids.add(item.id);
      item.kind=sections.get(key);
      item.image=photo(row.image);
      doc.entries.push(item);
    }
  }
  if (!valid || new TextEncoder().encode(JSON.stringify(doc)).length > 600000) return null;
  return {doc,images};
}
function publicResponse(response,revision) {
  if (revision) {
    response.headers.set("X-Atlas-Revision",String(revision));
    response.headers.set("Access-Control-Expose-Headers","X-Atlas-Revision");
  }
  response.headers.set("Access-Control-Allow-Origin",WEBSITE);
  response.headers.set("Cross-Origin-Resource-Policy","cross-origin");
  response.headers.set("Cache-Control","no-store");
  return response;
}
function imageIds(doc) {
  return new Set([doc?.image,...(doc?.entries || []).map(item=>item.image)].filter(Boolean));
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
      CREATE TABLE IF NOT EXISTS site_sections (name TEXT PRIMARY KEY, revision INTEGER NOT NULL, live TEXT, draft TEXT);
      CREATE TABLE IF NOT EXISTS site_images (id TEXT PRIMARY KEY, section TEXT NOT NULL, body TEXT NOT NULL, public INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS meta (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS publication (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL,
        completed INTEGER NOT NULL, enabled INTEGER NOT NULL, attempt INTEGER NOT NULL, run INTEGER NOT NULL);
      INSERT OR IGNORE INTO publication VALUES(1,1,0,0,0,0);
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
      if (readCookie(req,RETURN_PAGES)==='1') {
        return redirect(pagesURL,cookie(FLOW,'',0),cookie(RETURN_PAGES,'',0),cookie(SESSION,value,lifetime));
      }
      return finish('',cookie(SESSION,value,lifetime));
    } catch (err) { return authFailure(step,err); }
  }
  publication() { return this.first("SELECT * FROM publication WHERE id=1"); }
  pagesApp() {
    const app=this.first("SELECT v FROM auth WHERE k='pages'");
    return app && JSON.parse(app.v);
  }
  async connectPages(op,request,url) {
    let app=this.pagesApp();
    if (!app && op!=="pages-registered") return pagesForm();
    if (!app) {
      const flow=await checkCallback(request,url,op);
      if (!flow) return pagesScreen("验证已过期",'<a href="'+pagesURL+'">重新连接</a>');
      try {
        const result=await github('https://api.github.com/app-manifests/'+encodeURIComponent(flow.code)+'/conversions',{
          method:'POST',body:'',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10'}
        });
        if (result.owner?.id!==OWNER || !result.client_id || !result.pem ||
            !/^[a-z0-9-]+$/i.test(result.slug) || result.permissions?.actions!=="write" ||
            Object.keys(result.permissions).some(k=>!["actions","metadata"].includes(k))) {
          return pagesScreen("请核对发布应用","<p>请使用 J-TTTT 和本站提供的权限设置。</p>");
        }
        const client={id:result.client_id,pem:result.pem,slug:result.slug};
        this.db.exec("INSERT OR IGNORE INTO auth VALUES('pages',?)",JSON.stringify(client));
        app=this.pagesApp();
      } catch {
        return pagesScreen("暂时未能连接 GitHub","<p>请在本页刷新重试。无需再创建应用，请勿分享本页地址。</p>");
      }
    }
    const install="https://github.com/apps/"+app.slug+"/installations/new";
    if (op==="pages-registered") return redirect(install,cookie(FLOW,'',0));
    try {
      // Ignore installation_id in the redirect. Discover it through GitHub
      // using the signed app identity and the fixed repository instead.
      await pagesClient(app,OWNER,github);
    } catch {
      return pagesScreen("请确认安装范围",`<p>请选 Only select repositories，只勾选 J-TTTT/personal_web。已安装时请稍后重试。</p>
<a href="${install}">打开 GitHub 安装设置</a>　<a href="${pagesURL}">再次检查</a>`);
    }
    const state=this.publication();
    if (!state.enabled || state.attempt>=6) {
      this.db.exec("UPDATE publication SET enabled=1, attempt=0 WHERE id=1");
      await this.storage.setAlarm(Date.now()+1000);
    }
    return pagesScreen("自动发布已连接",`<p>发布或撤下内容后会自动更新网站。网页生成期间，访客可以先看上次发布的版本。</p>
<a href="https://github.com/J-TTTT/personal_web/actions/workflows/pages.yml">查看网站构建进度</a>`);
  }
  async alarm() {
    const {revision,completed,enabled,attempt,run}=this.publication();
    if (!enabled || completed>=revision || attempt>=6) return;
    const schedule=delay=>this.storage.setAlarm(Date.now()+delay);
    let next=run,done=false,failed=false;
    try {
      const client=await pagesClient(this.pagesApp(),OWNER,github);
      if (run) {
        const status=await client.status(run);
        if (status.status==="completed") {
          done=status.conclusion==="success";
          failed=!done;
          next=0;
        }
      } else {
        const result=await client.dispatch();
        next=result?.workflow_run_id || 0;
        done=!next; // Older GitHub versions acknowledge dispatch with HTTP 204.
      }
    } catch (err) {
      if (run && err.status===404) next=0;
      failed=true;
    }
    // An edit could have arrived while GitHub was answering.
    if (revision!==this.publication().revision) return schedule(2500);
    this.db.exec("UPDATE publication SET completed=?, run=?, attempt=? WHERE id=1",
      done ? revision : completed,next,failed ? attempt+1 : attempt);
    if (!done && (!failed || attempt<5)) await schedule(failed ? 30000*3**attempt : 60000);
  }
  posts() {
    return this.db.exec('SELECT body FROM posts ORDER BY rowid DESC').toArray().map(x=>JSON.parse(x.body));
  }
  revision() { return this.first('SELECT revision FROM meta WHERE id=1').revision; }
  privateDesk(expires) {
    return {owner:true,expires,revision:this.revision(),posts:this.posts(),
      drafts:this.db.exec('SELECT body FROM drafts ORDER BY rowid DESC').toArray().map(x=>JSON.parse(x.body))};
  }
  publicationData() {
    const rows=this.db.exec("SELECT name, live FROM site_sections WHERE live IS NOT NULL").toArray();
    const records=Object.fromEntries(rows.map(row=>[row.name,JSON.parse(row.live)]));
    return project(records,this.posts());
  }
  section(key) {
    const row=this.first("SELECT revision,live,draft FROM site_sections WHERE name=?",key);
    return row ? {revision:row.revision,live:JSON.parse(row.live),draft:JSON.parse(row.draft)}
               : {revision:0,live:null,draft:null};
  }
  saveSection(action,data) {
    const key=data?.key;
    if (!sections.has(key)) return fail("invalid",400);
    const current=this.section(key);
    if (current.revision!==data.revision) return fail("stale",409);
    const publish=action==="section-publish";
    const existing=new Set(this.db.exec("SELECT id FROM site_images WHERE section=?",key).toArray().map(row=>row.id));
    const next=action==="section-discard" ? {doc:null,images:new Map()}
      : normalizeSection(key,data.doc,publish,existing);
    if (!next) return fail("invalid",400);
    if (publish) {
      if (!safeTransition(next.doc,current.live,false)) return fail("protected",422);
      if (current.live?.entries?.some(row=>row.blind && !next.doc.entries.some(item=>item.id===row.id))) return fail("protected",422);
      for (const item of next.doc.entries||[]) {
        const previous=current.live?.entries?.find(x=>x.id===item.id);
        if (!safeTransition(item,previous,Array.isArray(data.unlock) && data.unlock.includes(item.id))) return fail("protected",422);
        if (next.doc.visibility!=="private") sharing(item,previous,random);
      }
    }
    const live=publish ? next.doc : current.live;
    const draft=publish ? null : next.doc;
    const revision=current.revision+1;
    const visible=imageIds(visibleDoc(live)), retained=new Set([...imageIds(live),...imageIds(draft)]);
    for (const [id,body] of next.images) {
      this.db.exec("INSERT INTO site_images VALUES(?,?,?,?)",id,key,body,Number(visible.has(id)));
    }
    for (const id of existing) {
      if (!retained.has(id)) this.db.exec("DELETE FROM site_images WHERE id=?",id);
      else this.db.exec("UPDATE site_images SET public=? WHERE id=? AND public<>?",Number(visible.has(id)),id,Number(visible.has(id)));
    }
    this.db.exec("INSERT OR REPLACE INTO site_sections VALUES(?,?,?,?)",key,revision,
      live && JSON.stringify(live),draft && JSON.stringify(draft));
    if (!publish) return json({revision,live,draft});
    const site=this.publicationData().sections;
    const expected=visibleDoc(live);
    const filtered=!!expected && (!site[key] || site[key].entries?.length!==expected.entries?.length);
    return json({revision,live,draft,visible:Object.keys(site),filtered});
  }
  image(id,auth) {
    const row=this.first("SELECT body,public FROM site_images WHERE id=? AND (public=1 OR ?=1)",id,Number(!!auth));
    if (!row) return fail("missing",404);
    const shown=row.public && Object.values(this.publicationData().sections).some(doc=>imageIds(doc).has(id));
    if (!auth && !shown) return fail("missing",404);
    const bytes=Uint8Array.from(atob(row.body),c=>c.charCodeAt(0));
    const response=new Response(bytes,{headers:{...security,"Content-Type":"image/webp"}});
    return shown ? publicResponse(response) : response;
  }
  change(op,data) {
    if (["section-draft","section-publish","section-discard"].includes(op)) return this.saveSection(op,data);
    if (!data || data.revision!==this.revision()) return fail('stale',409);
    const id = data.id;
    if (op === 'publish' || op === 'draft') {
      const item = clean(data.item,op==='publish');
      if (!item) return fail('invalid',400);
      if (op === 'publish') {
        const old=this.first("SELECT body FROM posts WHERE id=?",item.id);
        const previous=old && JSON.parse(old.body);
        if (!safeTransition(item,previous,false)) return fail("protected",422);
        sharing(item,previous,random);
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
    const saved=op==="publish" && this.first("SELECT body FROM posts WHERE id=?",data.item.id);
    return json({revision:this.revision(),...(saved?{item:JSON.parse(saved.body)}:{})});
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.origin !== ORIGIN || !url.pathname.startsWith(PREFIX)) return fail('missing',404);
    const op = url.pathname.slice(PREFIX.length);
    const get = request.method==='GET';
    if (get && ["site","posts","snapshot"].includes(op)) {
      const {revision}=this.publication();
      const {sections,posts}=this.publicationData();
      if (op==="posts") return publicResponse(json({posts}),revision);
      if (op==="site") return publicResponse(json({sections}),revision);
      return publicResponse(json({revision,sections,posts}),revision);
    }

    if (get && /^share\/[\w-]{43}$/.test(op)) {
      const item=this.publicationData().links.get(op.slice(6));
      if (!item) return fail("missing",404);
      const photo=item.image && this.first("SELECT body FROM site_images WHERE id=?",item.image)?.body;
      return linkPage(item,photo,security,random());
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
    if (get && op.startsWith("image/") && photoKey(op.slice(6))) return this.image(op.slice(6),auth);
    if (get && !auth && op==="pages-setup") return redirect(PREFIX+"login",cookie(RETURN_PAGES,"1",600));
    if (!auth) return fail('unauthorized',401);
    if (get && ["pages-setup","pages-registered","pages-installed"].includes(op)) {
      return this.connectPages(op,request,url);
    }
    if (get && op==='manage') {
      const key=url.searchParams.get("key");
      if (!sections.has(key)) return fail("invalid",400);
      const drafts=this.db.exec("SELECT name FROM site_sections WHERE draft IS NOT NULL").toArray().map(row=>row.name);
      const publicData=this.publicationData();
      const visible=Object.keys(publicData.sections);
      const exposed=publicData.sections[key]?.entries?.map(row=>row.id)||[];
      const schools=key==="honors" ? (publicData.sections.education?.entries||[]).map(({id,title,period})=>({id,title,period})) : undefined;
      return json({...this.section(key),drafts,visible,exposed,schools,expires:auth.expires});
    }
    if (get) return fail('missing',404);
    if (Number(request.headers.get('Content-Length'))>1500000) return fail('size',413);
    const body = await request.text();
    if (body.length>1500000) return fail('size',413);
    let data;
    try { data=JSON.parse(body); } catch { return fail('invalid',400); }
    // Recheck after reading the body. Save, publish and revision bumps are atomic.
    let notify=false;
    const response=this.storage.transactionSync(()=>{
      if (!active()) return fail('unauthorized',401);
      const result=this.change(op,data);
      if (result.ok && ["publish","withdraw","section-publish"].includes(op)) {
        this.db.exec("UPDATE publication SET revision=revision+1, attempt=0, run=0 WHERE id=1");
        notify=this.publication().enabled;
      }
      return result;
    });
    if (notify) await this.storage.setAlarm(Date.now()+2500);
    return response;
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
        'Content-Security-Policy':"default-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; connect-src 'self'; img-src 'self' data: https://tangjh-jt.cv; style-src 'nonce-"+nonce+"'; script-src 'nonce-"+nonce+"'"
      }});
    } catch { return fail('unavailable',503); }
  }};
}
