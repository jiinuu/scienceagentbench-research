import {test,expect} from "vitest";
import type {Run,TraceEvent} from "../src/trace-dashboard-data";
import {atlasTimeline} from "../src/task-map-atlas-data";
import {codeJourney,feedbackAtRequest,transferFrame} from "../src/task-map-atlas-transfer";
const part=(text:string)=>({text,chars:text.length,omittedAt:null});
const e=(id:string,kind:string,time:number,extra:Partial<TraceEvent>={}):TraceEvent=>({id,kind,offsetMs:time,at:null,line:1,source:"fixture",call:"a",stage:null,recordedStatus:null,status:"observed",durationMs:null,details:{},primary:true,links:[],...extra});
const fixture=():Run=>({events:[e("ask-a","request_input",0),e("answer-a","model_response",1,{body:{source:"response",origin:"saved",parts:{output:part('{"code":"print(1)"}')}}}),e("start-a","python_start",2,{links:["answer-a"],body:{source:"exec",origin:"saved",parts:{code:part("print(1)")}}}),e("end-a","python_execution",3,{links:["start-a"],body:{source:"exec",origin:"saved",parts:{stdout:part("1")}}}),e("attach-a","attachment",4,{call:"b",links:["end-a","ask-b"]}),e("ask-b","request_input",5,{call:"b",links:["attach-a"],body:{source:"request",origin:"saved",parts:{input:part('feedback: 1')}}})],feedback:[{origin:"end-a",attachment:"attach-a",response:null,status:"matched_input",exactFailure:false}],condition:{harness:"test"}} as unknown as Run);

test("the full generated-code to execution to next-request chain follows actual IDs",()=>{
 const r=fixture(),journey=codeJourney(r,atlasTimeline(r),5);
 expect(journey.steps.map(s=>s.event)).toEqual(["answer-a","start-a","end-a","ask-b"]);expect(journey.codeMatch).toBe("exact");
 expect(journey.steps[3].basis).toBe("결과 ID → 요청 ID");
});
test("an execution start never exposes its future result or next request",()=>{
 const r=fixture(),j=codeJourney(r,atlasTimeline(r),2);
 expect(j.steps.map(s=>s.event)).toEqual(["answer-a","start-a",undefined,undefined]);
 expect(transferFrame(atlasTimeline(r),2,"work","runner")).toBeUndefined();
});
test("multiple cells under one model call require an execution ID, not a guessed last cell",()=>{
 const r=fixture();r.events.splice(4,0,e("other-start","python_start",3.1),e("other-end","python_execution",3.2,{links:["other-start"]}));
 const frames=atlasTimeline(r),j=codeJourney(r,frames,frames.length-1);
 expect(j.steps[1].event).toBeUndefined();expect(j.steps[2].event).toBeUndefined();
 const exact=codeJourney(r,frames,frames.findIndex(f=>f.event.id==="end-a"));expect(exact.steps[1].event).toBe("start-a");
});
test("unrelated result IDs cannot be attributed to a later request by time alone",()=>{
 const r=fixture();r.feedback=[];r.events=r.events.filter(e=>e.kind!=="attachment");r.events.at(-1)!.links=[];
 expect(codeJourney(r,atlasTimeline(r),4).steps[3].event).toBeUndefined();expect(feedbackAtRequest(r,atlasTimeline(r),r.events.at(-1)!)).toEqual([]);
});
test("raw code changes and missing excerpts are distinguished",()=>{
 const r=fixture();r.events[2].body!.parts.code!.text="print(2)";
 expect(codeJourney(r,atlasTimeline(r),3).codeMatch).toBe("different");
 r.events[2].body!.parts.code!.omittedAt="end";
 expect(codeJourney(r,atlasTimeline(r),3).codeMatch).toBe("unavailable");
});
test("empty runs and not-yet-recorded attachment evidence remain unavailable",()=>{
 const r=fixture();expect(codeJourney({...r,events:[]},[],0).steps.every(s=>!s.event)).toBe(true);
 expect(feedbackAtRequest(r,atlasTimeline(r).slice(0,4),r.events[5])).toEqual([]);
});
test("archives without start events link the execution record without inventing a start timestamp",()=>{
 const r=fixture();r.events=r.events.filter(e=>e.id!=="start-a");r.events.find(e=>e.id==="end-a")!.links=["answer-a"];
 const j=codeJourney(r,atlasTimeline(r),r.events.length-1);
 expect(j.steps[1]).toMatchObject({event:"end-a",basis:"실행 코드 기록 · 시작 사건 미수집"});
 expect(j.steps[2].event).toBe("end-a");
});
