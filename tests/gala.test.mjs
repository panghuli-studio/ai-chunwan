import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { parse } from "yaml"
import { readShows, order } from "../lib/shows.ts"
import { form } from "../lib/gala.ts"

test("点子和素材进入广场，赞助单独登记", () => {
  for (const key of ["idea","work","support"]) {
    const file = new URL(form(key)).searchParams.get("template")
    const template = parse(readFileSync(".github/ISSUE_TEMPLATE/"+file, "utf8"))
    assert.equal(template.labels.includes("节目"),key !== "support")
    assert.equal(template.body.filter(x=>x.validations?.required).length,1)
    assert.ok(template.name && template.description)
  }
})
test("按正文赞数排序，同票按编号，最新投稿独立排序", () => {
  const list = [{id:1,votes:3},{id:3,votes:0},{id:2,votes:3}]
  assert.deepEqual(order(list,"votes").map(x=>x.id),[2,1,3])
  assert.deepEqual(order(list,"new").map(x=>x.id),[3,2,1])
})
test("过滤 PR、非投稿和跨页重复项，保留零票",async t=>{
  function item(number){return {number,title:"【点子】拜年",labels:[{name:"节目"}],reactions:{"+1":0,total_count:20}}}
  t.mock.method(globalThis,"fetch",async url=>{
    const first = new URL(url).searchParams.get("page")==="1"
    return Response.json(first?Array.from({length:100},(_,i)=>item(i+1)):[item(100),{...item(102),pull_request:{}},{...item(103),labels:[]},item(104)])
  })
  const list=await readShows(new AbortController().signal)
  assert.equal(list.length,101)
  assert.deepEqual(list.at(-1),{id:104,name:"拜年",category:"点子",votes:0})
})
test("接口异常不应冒充空列表",async t=>{
  t.mock.method(globalThis,"fetch",async()=>new Response("",{status:403}))
  await assert.rejects(readShows(new AbortController().signal),/403/)
})
test("两类投稿都展示免责说明，要求单独勾选版权确认",()=>{
  for(const name of ["idea","work"]) {
    const data=parse(readFileSync(".github/ISSUE_TEMPLATE/"+name+".yml","utf8"))
    const rights=data.body.find(x=>x.id==="rights")
    assert.equal(rights.type,"checkboxes")
    assert.equal(rights.attributes.options[0].required,true)
    assert.match(rights.attributes.options[0].label,/授权/)
    assert.match(rights.attributes.description,/copyright.md/)
  }
})
