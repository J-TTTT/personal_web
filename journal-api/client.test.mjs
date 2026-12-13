import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test("Journal hides owner controls, never renders drafts in public entries and locks on logout",async()=>{
  const published={id:"post-1-2-3",title:"public",period:"2026-12-13",tag:"record",detail:"<b>content</b>"};
  const draft={...published,title:"secret draft",detail:"a private observation"};
  const calls=[], listeners={};
  const dialog={open:false,addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},replaceChildren(){this.innerHTML="";}};
  let owner=false;
  let readLocal=false;
  const location=new URL("https://tangjh-field-journal.561809993.workers.dev/api/journal/desk#journal");
  let exitURL;
  location.replace=url=>{exitURL=url;};
  const context={
    document:{getElementById:()=>dialog,querySelector:()=>null,addEventListener:(name,fn)=>listeners[name]=fn},
    window:{addEventListener(){}},localStorage:{ getItem(){readLocal=true;return null;} },
    URL, AbortSignal, location, setTimeout, clearTimeout, Date, console,
    async fetch(url,opts) {
      calls.push([url,opts.credentials]);
      if (url.endsWith("/posts")) return Response.json({posts:[published]});
      if (url.endsWith("/logout")) owner=false;
      return Response.json(owner ? {owner,expires:Date.now()/1000+60,revision:2,posts:[published],drafts:[draft]}:{owner});
    }
  };
  runInNewContext(readFileSync(new URL("../notebook/journal.js",import.meta.url),"utf8"),context);
  const journal=context.window.createJournal({esc:v=>String(v||'').replaceAll('<','&lt;'),language:()=>0,
    published:[],onRefresh(){},onChange(){}});
  const page=()=>journal.actions()+journal.archive()+journal.article(journal.entries()[0]);
  const click=name=>listeners.click({target:{closest:()=>({dataset:{journal:name},closest:()=>null})}});
  const reader={...context,window:{addEventListener(){}},location:new URL("https://tangjh-jt.cv/#journal"),
    document:{...context.document,addEventListener(){}}};
  runInNewContext(readFileSync(new URL("../notebook/journal.js",import.meta.url),"utf8"),reader);
  const publicJournal=reader.window.createJournal({esc:String,language:()=>0,published:[],onRefresh(){},onChange(){}});
  assert.equal(publicJournal.loginLabel(),"站长登录");
  assert.doesNotMatch(publicJournal.actions()+publicJournal.archive(),/站长登录|data-journal="login"/);
  assert.match(publicJournal.actions(),/data-jump="entries"/);
  await journal.sync();
  assert.match(page(),/站长登录/);
  assert.doesNotMatch(page(),/写日志|保存草稿|草稿箱|编辑|导入|secret draft|<b>content/);
  assert.deepEqual(calls[0],["/api/journal/posts","omit"]);
  click("write");
  assert.equal(dialog.open,false);
  assert.equal(readLocal,false);
  owner=true;
  await journal.sync();
  assert.match(page(),/写日志/);
  assert.match(page(),/草稿箱/);
  assert.doesNotMatch(page(),/secret draft/);
  click("drafts");
  assert.match(dialog.innerHTML,/secret draft/);
  click("close");
  click("logout");
  await new Promise(setImmediate);
  assert.equal(owner,false);
  assert.equal(exitURL,"https://tangjh-jt.cv/#journal");
  assert.doesNotMatch(page(),/编辑|草稿箱|写日志|secret draft/);
});
