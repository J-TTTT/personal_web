import {test} from "node:test";
import assert from "node:assert/strict";
import {prepare} from "../tools/build-pages.mjs";

test("Only a consistent public snapshot and matching public images enter the HTML build",async t=>{
  const id="img-"+"a".repeat(43);
  const text="</script><script>unsafe()</script>& $& $' $`";
  const snapshot={revision:18,sections:{profile:{label:"About",intro:"",brand:"Site",name:text,image:id}},
    posts:[{id:"post-1-2-3",title:"Note",detail:text,period:"2026-12-13",tag:""}]};
  const headers={"access-control-allow-origin":"https://tangjh-jt.cv"};
  let input=snapshot,changed=false,unavailable=false;
  t.mock.method(globalThis,"fetch",async(url,init)=>{
    assert.equal(init.credentials,"omit");
    assert.equal(init.redirect,"error");
    const prefix="https://tangjh-field-journal.561809993.workers.dev/api/journal/";
    if (url===prefix+"snapshot") return Response.json(input,{headers});
    assert.equal(url,prefix+"image/"+id);
    if (changed) input={...snapshot,revision:19};
    return new Response("RIFF1234WEBPVP8 data",{
      headers:{...headers,"content-type":"image/webp"},status:unavailable?404:200});
  });
  const {html,images}=await prepare();
  assert.deepEqual([...images.keys()],[id]);
  assert.ok(!html.includes(text));
  const encoded=html.match(/id="published-snapshot" type="application\/json">([^<]+)<\/script>/)[1];
  assert.deepEqual(JSON.parse(encoded),snapshot);
  for (input of [{...snapshot,drafts:[]},{...snapshot,posts:[{...snapshot.posts[0],private:"x"}]},
    {...snapshot,sections:{profile:{...snapshot.sections.profile,image:"../../file"}}}]) {
    await assert.rejects(prepare);
  }
  input=snapshot;
  unavailable=true;
  await assert.rejects(prepare);
  unavailable=false;
  changed=true;
  await assert.rejects(prepare);
});
