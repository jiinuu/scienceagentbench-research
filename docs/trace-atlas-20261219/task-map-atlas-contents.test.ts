import {test,expect} from "vitest";
import type {Run,TraceEvent} from "../src/trace-dashboard-data";
import {atlasNodes} from "../src/task-map-atlas-data";
import {interiorFiles,pathTree,stepContents,type AtlasRoom} from "../src/task-map-atlas-contents";
const run=(taskMap:Run["taskMap"])=>({taskMap,events:[],condition:{harness:"fixture",model:"test"}} as unknown as Run);
const room=(container:string,purpose="agent"):AtlasRoom=>({container,purpose,image:"fixture",offline:true,rootReadonly:true,inputReadonly:true,workTmpfs:true,steps:[{start:container+"-s",end:container+"-e",op:"write_file",path:"/work/run.py",status:"ok",ms:5,code:[container]}]});
const event=(id:string,path:string,code:string):TraceEvent=>({id,kind:"python_execution",source:"write_file.jsonl",line:1,details:{operation:"write_file",path},body:{source:"saved",origin:"saved",parts:{code:{text:code,chars:code.length,omittedAt:null}}}} as unknown as TraceEvent);

test("the complete task tree retains nested and evaluation-only files",()=>{
  const files=Array.from({length:18},(_,i)=>({path:(i%2?"input/deep/":"evaluator/")+i+".json",role:i%2?"input":"verifier"}));
  const rows=pathTree(interiorFiles(run({name:"fixture",files}),"task",[]));
  expect(rows.filter(r=>r.file).map(r=>r.path).sort()).toEqual(files.map(f=>f.path).sort());
  expect(rows.some(r=>r.file?.role==="verifier")).toBe(true);
  expect(rows.find(r=>r.path==="input/deep")?.directory).toBe(true);
});

test("the same path in another container cannot replace a file body",()=>{
  const a=room("a"),b=room("b"),r=run({name:"fixture",files:[],dockerRooms:[a,b]});
  const seen=[event("a-e","/work/run.py","code A"),event("b-e","/work/run.py","code B")];
  expect(interiorFiles(r,"work",seen,a).find(f=>f.path==="/work/run.py")).toMatchObject({body:"code A",eventId:"a-e"});
  expect(interiorFiles(r,"work",seen,b).find(f=>f.path==="/work/run.py")).toMatchObject({body:"code B",eventId:"b-e"});
});

test("future operation paths remain identifiable without revealing future code or output",()=>{
  const a=room("a"),r=run({name:"fixture",files:[],dockerRooms:[a]});
  expect(interiorFiles(r,"work",[],a)[0]).toMatchObject({path:"/work/run.py",observed:false,body:undefined});
  expect(stepContents({...a.steps[0],preview:["future output"]},[])).toMatchObject({started:false,done:false,code:null,stdout:null,stderr:null});
});

test("empty captured files and full-body provenance survive subsequent execution metadata",()=>{
  const a=room("a");a.steps.push({start:"py-s",end:"py-e",op:"execute_python",path:"/work/run.py",status:"ok",ms:1,code:[]});
  const r=run({name:"fixture",files:[],dockerRooms:[a]});
  const value=interiorFiles(r,"work",[event("a-e","/work/run.py","")],a)[0];
  expect(value).toMatchObject({body:"",partial:false,role:"generated",eventId:"a-e"});
  expect(value.source).toContain("write_file");
});

test("all recorded container roles receive a visible node without assuming isolation",()=>{
  const r=run({name:"fixture",files:[],dockerRooms:[room("eval","evaluator"),room("replay","replay")]});
  const nodes=atlasNodes(r);
  expect(nodes.find(n=>n.role==="grade")?.label).toBe("평가 환경");
  expect(nodes.some(n=>n.role==="replay")).toBe(true);
  expect(nodes.find(n=>n.role==="work")?.recorded).toBe(false);
});
