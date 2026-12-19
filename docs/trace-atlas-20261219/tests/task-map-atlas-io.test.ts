import {test,expect} from "vitest";
import type {Run,TraceEvent} from "../src/trace-dashboard-data";
import {atlasTimeline} from "../src/task-map-atlas-data";
import {callIO,harnessFlow,requestBlocks,responseBlocks} from "../src/task-map-atlas-io";
const part=(text:string)=>({text,chars:text.length,omittedAt:null});
const e=(id:string,kind:string,time:number,extra:Partial<TraceEvent>={}):TraceEvent=>({id,kind,offsetMs:time,at:null,line:1,source:"fixture.jsonl",call:"call-a",stage:null,recordedStatus:null,status:"observed",durationMs:null,details:{},primary:true,links:[],...extra});
const run=(events:TraceEvent[],harness="sab-self-debug"):Run=>({events,feedback:[],condition:{harness},taskMap:{name:"fixture",files:[]}} as unknown as Run);

test("request shows the complete message order and keeps instructions, old code, feedback and tools distinct",()=>{
 const blocks=requestBlocks(JSON.stringify({instructions:"Exact task instructions",input:[{role:"user",content:[{type:"input_text",text:"Dataset contract"}]},{role:"assistant",content:"Old code"},{type:"function_call_output",call_id:"tool-a",output:"Actual stderr"}],tools:[{type:"function",name:"python"}]}));
 expect(blocks.map(b=>[b.kind,b.text])).toEqual([["instruction","Exact task instructions"],["message","Dataset contract"],["history","Old code"],["feedback","Actual stderr"],["tools",JSON.stringify([{type:"function",name:"python"}],null,2)]]);
});

test("generated code, additional files and tool actions remain visible without interpreting encrypted reasoning",()=>{
 const blocks=responseBlocks(JSON.stringify({output:[{type:"reasoning",encrypted_content:"not-readable",summary:[]},{type:"message",content:[{type:"output_text",text:'```python\nprint(1)\n```\n```requirements.txt\npandas==2.2.3\n```'}]},{type:"function_call",name:"execute_python",call_id:"tool-a",arguments:JSON.stringify({code:"print(2)",files:{"notes.txt":"saved text"}})}]}));
 expect(blocks.filter(b=>b.kind==="code").map(b=>b.text)).toEqual(["print(1)\n","pandas==2.2.3\n","print(2)"]);
 expect(blocks.some(b=>b.kind==="file"&&b.text==="saved text")).toBe(true);
 expect(blocks.find(b=>b.kind==="action")?.text).toContain("tool-a");
 expect(blocks.some(b=>b.text.includes("not-readable"))).toBe(false);
});

test("composed user input is separated by its explicit fields without summarizing any values",()=>{
 const original={task:{dataset:"public/train.csv"},instruction:"Keep this exact full instruction.",context:{status:"ready"},trajectory:["last execution"],operations:["read_file","execute_python"]};
 const blocks=requestBlocks(JSON.stringify([{role:"user",content:JSON.stringify(original)}]));
 expect(blocks.map(b=>b.kind)).toEqual(["message","instruction","history","history","tools"]);
 expect(blocks.map(b=>b.text)).toEqual(Object.values(original).map(v=>typeof v==="string"?v:JSON.stringify(v,null,2)));
});

test("ReAct named actions remain actions rather than being mislabeled as generated Python",()=>{
 const blocks=responseBlocks(JSON.stringify({output:[{type:"message",content:[{text:JSON.stringify({thought:"Public action rationale",action:{prepare:"Prepare features"}})}]}]}));
 expect(blocks.map(b=>b.kind)).toEqual(["reason","action"]);expect(blocks[1]).toMatchObject({label:"선택한 행동 · prepare",text:"Prepare features"});
});

test("Runner preparation is visible before the first API call without claiming it was sent",()=>{
 const r=run([e("prepared","request_composition",0,{call:null,body:{source:"prepared",origin:"saved",parts:{input:part("prepared input")}}}),e("request","request_input",1)]);
 expect(callIO(r,atlasTimeline(r),0).input).toMatchObject({state:"prepared",raw:"prepared input"});
 expect(callIO(r,atlasTimeline(r),1).input).toMatchObject({state:"missing",blocks:[]});
});

test("a saved response is not exposed at the request, and a new call cannot inherit the previous call output",()=>{
 const r=run([e("ask-a","request_input",0,{body:{source:"input",origin:"saved",parts:{input:part('[{"role":"user","content":"first input"}]')}}}),e("answer-a","model_response",10,{body:{source:"output",origin:"saved",parts:{output:part('{"code":"first generated code"}')}}}),e("ask-b","request_input",20,{call:"call-b",body:{source:"input",origin:"saved",parts:{input:part('[{"role":"user","content":"new feedback"}]')}}})]);
 const frames=atlasTimeline(r);
 expect(callIO(r,frames,0).output).toMatchObject({state:"waiting",blocks:[]});
 expect(callIO(r,frames,1).output.blocks[0].text).toBe("first generated code");
 expect(callIO(r,frames,2)).toMatchObject({call:"call-b",ordinal:2,output:{state:"waiting",blocks:[]}});
 expect(callIO(r,frames,2).input.blocks[0].text).toBe("new feedback");
});

test("an exact wire payload is preferred to a reconstructed request and raw remains unchanged",()=>{
 const payload=JSON.stringify({instructions:"Unchanged full instructions",input:"actual input"});
 const r=run([e("request","request_input",0,{wireRequests:[{payload,status:"sent",httpStatus:200}],body:{source:"input",origin:"reconstructed",parts:{input:part("summarized input")}}})]);
 const side=callIO(r,atlasTimeline(r),0).input;
 expect(side.raw).toBe(payload);expect(side.blocks.map(b=>b.text)).toEqual(["Unchanged full instructions","actual input"]);
});

test("old metadata stays metadata and unavailable bodies are explicitly missing",()=>{
 const r=run([e("request","request_input",0),e("response","model_response",10)]);
 r.taskMap!.firstHandoff={call:"call-a",source:"fixture",prepared:"fixture",fields:["objective","input_contract"],toolCount:0};
 const io=callIO(r,atlasTimeline(r),1);
 expect(io.fields).toEqual(["objective","input_contract"]);expect(io.input).toMatchObject({state:"missing",blocks:[]});expect(io.output).toMatchObject({state:"missing",blocks:[]});
});

test("code-only archives are marked partial and are gated by an observed response",()=>{
 const r=run([e("request","request_input",0),e("response","model_response",10)]);
 r.taskMap!.selfDebugTurns=[{call:"call-a",request:[{role:"user",content:"Exact saved request"}],code:"saved generated code"}] as NonNullable<Run["taskMap"]>["selfDebugTurns"];
 expect(callIO(r,atlasTimeline(r),0).output.state).toBe("waiting");
 expect(callIO(r,atlasTimeline(r),1).output).toMatchObject({state:"recorded",partial:true,blocks:[{text:"saved generated code"}]});
});

test("a richer response mirror replaces only the same call after the mirror arrives",()=>{
 const r=run([e("request","request_input",0),e("mirror-a","model_response",10),e("mirror-b","model_response",11,{body:{source:"output",origin:"saved",parts:{output:part("Actual response text")}}})]);
 expect(callIO(r,atlasTimeline(r),1).output.state).toBe("missing");
 expect(callIO(r,atlasTimeline(r),2).output).toMatchObject({state:"recorded",raw:"Actual response text"});
});

test("ReAct highlights observed action, execution, observation and next input instead of a numeric phase index",()=>{
 const r=run([e("input","request_input",0),e("memory","memory_retrieval",1),e("response","model_response",2),e("python","python_start",3),e("observation","python_execution",4),e("next","request_input",5,{call:"call-b"})],"react-run-memory");
 const frames=atlasTimeline(r);
 expect(frames.map((_,cursor)=>{const flow=harnessFlow(r,frames,cursor);return flow.steps[flow.current].label;})).toEqual(["입력","기억 조회","행동 설명","도구 실행","관측","다음 요청"]);
 expect(harnessFlow(r,frames,3).steps.find(p=>p.label==="관측")?.event).toBeUndefined();
});
