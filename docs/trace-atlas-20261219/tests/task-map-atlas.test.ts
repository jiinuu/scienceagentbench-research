import {readFileSync} from "node:fs";
import {test,expect} from "vitest";
import {snapshotSchema,type Run,type TraceEvent} from "../src/trace-dashboard-data";
import {atlasNodes,atlasTimeline,cellFor,reasoningFor,roleFor} from "../src/task-map-atlas-data";
const base=snapshotSchema.parse(JSON.parse(readFileSync("public/data/trace-dashboard.sample.json","utf8"))).runs[0];
const e=(id:string,kind:string,offsetMs:number|null,extra:Partial<TraceEvent>={}):TraceEvent=>({...base.events[0],id,kind,offsetMs,details:{},body:undefined,call:"opaque-call",stage:null,links:[],...extra});
const run=(events:TraceEvent[]):Run=>({...base,events,taskMap:undefined,reactTrace:undefined,feedback:[]});
const part=(text:string)=>({text,chars:text.length,omittedAt:null});

test("timeline keeps every event, sorts recorded times, and retains unknown times",()=>{
  const r=run([e("grade","evaluation",500),e("start","run_start",0),e("unknown","new_kind",null),e("py","python_execution",100)]);
  expect(atlasTimeline(r).map(f=>f.event.id)).toEqual(["start","py","grade","unknown"]);
  expect(atlasTimeline(r).at(-1)?.at).toBeNull();
});
test("Python alone does not prove Docker or evaluation isolation",()=>{
  const nodes=atlasNodes(run([e("py","python_execution",10),e("eval","evaluation",20)]));
  expect(nodes.find(n=>n.role==="work")?.runtime).toBeUndefined();
  expect(nodes.find(n=>n.role==="grade")?.label).toBe("평가 환경");
  expect(nodes.some(n=>n.role==="memory")).toBe(false);
});
test("explicit architecture preserves custom components and phases",()=>{
  const r=run([]);r.taskMap={name:"test",files:[],architecture:{version:"custom/1",nodes:[{id:"my-memory",role:"memory",label:"장기 기억",parent:"runner",recorded:false}],phases:["관측","계획","회고"]}};
  expect(atlasNodes(r).find(n=>n.id==="my-memory")).toMatchObject({parent:"runner",label:"장기 기억",recorded:false});
});
test("API operations are not misclassified by an evaluation stage",()=>{
  expect(roleFor(e("r","model_response",10,{stage:"evaluation"}))).toBe("model");
  expect(roleFor(e("q","request_input",0,{stage:"memory"}))).toBe("runner");
});
test("future response summaries are not exposed at the request, even without timestamps",()=>{
  const q=e("q","request_input",null),r=e("r","model_response",null,{reasoningSummary:{count:1,fragments:["visible summary"]}});
  const value=run([q,r]);expect(reasoningFor(value,q).official).toEqual([]);expect(reasoningFor(value,r).official).toEqual(["visible summary"]);
});
test("reasoning summary, visible reason and private encrypted data remain distinct",()=>{
  const body=JSON.stringify({output:[{type:"reasoning",summary:[{text:"official summary"}],encrypted_content:"hidden-encrypted-value"},{type:"message",content:[{type:"output_text",text:JSON.stringify({reason:"visible agent explanation"})}]}]});
  const response=e("r","model_response",100,{body:{source:"file",origin:"saved",parts:{output:part(body)}},details:{reasoning_tokens:40}});
  const result=reasoningFor(run([response]),response);
  expect(result).toMatchObject({official:["official summary"],agent:["visible agent explanation"],tokens:40});
  expect(JSON.stringify(result)).not.toContain("hidden-encrypted-value");
});
test("zero returned summaries differs from missing body or unrecorded summary status",()=>{
  const no=e("no","model_response",1,{reasoningSummary:{count:0}});
  const count=e("count","model_response",2,{reasoningSummary:{count:2}});
  expect(reasoningFor(run([no]),no).status).toBe("not_returned");
  expect(reasoningFor(run([count]),count).status).toBe("count_only");
  expect(reasoningFor(run([e("r","model_response",3)]),e("r","model_response",3)).status).toBe("not_recorded");
});
test("a count-only mirror cannot hide an already observed official summary",()=>{
  const native=e("native","model_response",10,{reasoningSummary:{count:2}});
  const rich=e("rich","model_response",11,{reasoningSummary:{count:2,fragments:["saved summary"]}});
  const later=e("later","python_execution",20);
  expect(reasoningFor(run([native,rich,later]),later).official).toEqual(["saved summary"]);
  expect(reasoningFor(run([native,rich,later]),native).official).toEqual([]);
});
test("multiple Python executions in one call retain their own code and output",()=>{
  const first=e("py-a","python_execution",30,{body:{source:"a",origin:"saved",parts:{code:part("print('a')"),stdout:part("a")}}});
  const second=e("py-b","python_execution",60,{body:{source:"b",origin:"saved",parts:{code:part("print('b')"),stdout:part("b")}}});
  const r=run([first,second]),frames=atlasTimeline(r);
  expect(cellFor(r,frames,0)).toMatchObject({code:"print('a')",stdout:"a"});
  expect(cellFor(r,frames,1)).toMatchObject({code:"print('b')",stdout:"b"});
});
test("execution start reveals the submitted code but no future output",()=>{
  const start=e("s","python_start",10,{body:{source:"start",origin:"saved",parts:{code:part("run()")}}});
  const end=e("f","python_execution",30,{links:["s"],body:{source:"end",origin:"saved",parts:{stdout:part("future output")}}});
  const r=run([start,end]);expect(cellFor(r,atlasTimeline(r),0)).toMatchObject({done:false,code:"run()",stdout:null});
  expect(cellFor(r,atlasTimeline(r),1)).toMatchObject({done:true,code:"run()",stdout:"future output"});
});
test("a later call cannot borrow another cell's unlinked turn output",()=>{
  const a=e("a","python_execution",1),b=e("b","python_execution",2);
  const r=run([a,b]);r.taskMap={name:"x",files:[],selfDebugTurns:[{call:"opaque-call",request:[],code:"not execution specific",stdout:"wrong output"}]};
  expect(cellFor(r,atlasTimeline(r),1)).toMatchObject({code:"",stdout:null});
});
