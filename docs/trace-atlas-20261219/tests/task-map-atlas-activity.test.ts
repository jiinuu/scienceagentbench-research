import {test,expect} from "vitest";
import type {Run,TraceEvent} from "../src/trace-dashboard-data";
import {atlasTimeline} from "../src/task-map-atlas-data";
import {cellLight,eventAtCursor,eventChannels,fileLights,playbackActivity} from "../src/task-map-atlas-activity";
import type {AtlasRoom} from "../src/task-map-atlas-contents";
const part=(text:string)=>({text,chars:text.length,omittedAt:null});
const e=(id:string,kind:string,time:number,extra:Partial<TraceEvent>={}):TraceEvent=>({id,kind,offsetMs:time,at:null,line:1,source:"fixture.jsonl",call:"call-a",stage:null,recordedStatus:null,status:"observed",durationMs:null,details:{},primary:true,links:[],...extra});
const room=(id:string,path="/input/data.csv",op="read_file"):AtlasRoom=>({container:id,image:"fixture",purpose:"agent",offline:true,rootReadonly:true,inputReadonly:true,workTmpfs:true,steps:[{start:id+"-start",end:id+"-end",op,path,ms:10,status:"ok",code:["recorded code"],preview:["future output"],stdoutChars:13}]});
const run=(events:TraceEvent[],rooms:AtlasRoom[]=[]):Run=>({events,feedback:[],condition:{harness:"test"},taskMap:{name:"fixture",files:[],dockerRooms:rooms}} as unknown as Run);

test("file reading stays lit inside its span and never lights the same path in another container",()=>{
 const a=room("a"),b=room("b"),r=run([e("a-start","span_start",0),e("middle","collector_health",5),e("a-end","span_end",10),e("next","collector_health",11)],[a,b]),frames=atlasTimeline(r);
 const active=playbackActivity(r,frames,1);
 expect(fileLights(active.files,"/input/data.csv","work","a")?.event).toBe("a-start");
 expect(fileLights(active.files,"/input/data.csv","work","b")).toBeUndefined();
 expect(playbackActivity(r,frames,2).files[0].event).toBe("a-end");
 expect(playbackActivity(r,frames,3).files).toEqual([]);
});

test("a running code cell is tied to its own execution IDs",()=>{
 const a=room("a","/work/run.py","execute_python"),r=run([e("a-start","span_start",0),e("middle","collector_health",5),e("a-end","span_end",10)],[a]),frames=atlasTimeline(r),activity=playbackActivity(r,frames,1);
 expect(cellLight(activity,{event:frames[0].event,start:frames[0].event} as never)?.state).toBe("running");
 expect(cellLight(activity,{event:e("other","python_execution",1),start:e("other-s","python_start",0)} as never)).toBeUndefined();
 expect(playbackActivity(r,frames,2)).toMatchObject({actor:"작업 Docker · Python 실행",target:"Runner"});
});

test("opening a start record does not expose the future result stored in span metadata",()=>{
 const a=room("a","/work/run.py","execute_python"),r=run([e("a-start","span_start",0),e("a-end","span_end",10,{body:{source:"body",origin:"saved",parts:{stdout:part("actual stdout")}}})],[a]),frames=atlasTimeline(r);
 expect(eventChannels(frames[0],[frames[0].event]).stdout).toBeUndefined();
 expect(eventChannels(frames[0],[frames[0].event]).output).toBeUndefined();
 expect(eventChannels(frames[1],frames.map(f=>f.event)).stdout?.text).toBe("actual stdout");
 expect(eventAtCursor(frames,0,"a-end")).toBeUndefined();
});

test("a path mentioned in model code is not evidence of a file read",()=>{
 const r=run([e("response","model_response",0,{body:{source:"response",origin:"saved",parts:{code:part("pd.read_csv('/input/data.csv')")}}})]);
 expect(playbackActivity(r,atlasTimeline(r),0).files).toEqual([]);
});

test("verified public-input parts light their unique declared file as sent, not as read",()=>{
 const r=run([e("request","request_input",0)]);
 r.taskMap!.files=[{path:"input/schema.json",role:"input"},{path:"evaluator/schema.json",role:"verifier"}];
 r.taskMap!.instructionDelivery={version:1,source:"fixture",parts:[{id:"schema.json",label:"schema.json",scope:"complete_file",text:"{}",bytes:2,sha256:"fixture",masked:false}],calls:[{call:"call-a",requestEvent:"request",responseEvent:null,requestBodySha256:"fixture",wireObserved:true,status:"matched",checks:[{partId:"schema.json",status:"matched",message:1,actual:"{}",masked:false,reason:"exact"}]}]};
 const a=playbackActivity(r,atlasTimeline(r),0);
 expect(a.files).toEqual([{path:"input/schema.json",role:"task",event:"request",label:"요청에 포함"}]);
 expect(a.verb).toBe("실제 요청 전송");
 r.taskMap!.files.push({path:"other/schema.json",role:"input"});
 expect(playbackActivity(r,atlasTimeline(r),0).files).toEqual([]);
});

test("feedback lights only an explicit, already-seen origin",()=>{
 const r=run([e("origin","python_execution",0),e("unrelated","python_execution",2),e("feedback","attachment",3)]);
 r.feedback=[{origin:"origin",attachment:"feedback",response:null,status:"observed",exactFailure:false}];
 const a=playbackActivity(r,atlasTimeline(r),2);
 expect(a.origins).toEqual(["origin"]);expect(a.steps[0]).toMatchObject({start:"origin",state:"transfer",event:"feedback"});
 expect(a.steps.some(s=>s.start==="unrelated")).toBe(false);
});

test("native execution output takes code only from an explicitly linked start",()=>{
 const start=e("start","python_start",0,{body:{source:"start",origin:"saved",parts:{code:part("correct()")}}}),other=e("other","python_start",1,{body:{source:"other",origin:"saved",parts:{code:part("wrong()")}}}),end=e("end","python_execution",2,{links:["start"],body:{source:"end",origin:"saved",parts:{stderr:part("actual error")}}}),r=run([start,other,end]),frames=atlasTimeline(r);
 expect(eventChannels(frames[2],[start,other,end])).toMatchObject({code:{text:"correct()"},stderr:{text:"actual error"}});
});

test("archived ReAct bodies use an exact execution or unambiguous response link",()=>{
 const output=e("result","python_execution",1),response=e("response","model_response",2),r=run([output,response]);
 r.reactTrace={steps:[{callId:"call-a",responseId:"response-id",sourceEvent:"source",response:"stored response",executions:[{id:"result",code:"stored code",stdout:"stored stdout",stderr:"",result:"stored output"},{id:"other",code:"wrong code",stdout:"wrong stdout",stderr:"",result:"wrong output"}]}]} as unknown as Run["reactTrace"];
 const frames=atlasTimeline(r);
 expect(eventChannels(frames[0],[output],r)).toMatchObject({code:{text:"stored code"},stdout:{text:"stored stdout"},output:{text:"stored output"}});
 expect(eventChannels(frames[1],[output,response],r).output?.text).toBe("stored response");
 r.events.push(e("duplicate","model_response",3));
 expect(eventChannels(frames[1],[output,response],r).output).toBeUndefined();
});

test("container control and task preparation use the recorded actors in the diagram",()=>{
 const a=room("grade","/task/score.py","execute_python");a.purpose="evaluator";
 const r=run([e("prepared","instruction_delivery",0,{details:{time_basis:"original_preflight"}}),e("grade-start","span_start",1),e("grade-end","span_end",2)],[a]);
 const frames=atlasTimeline(r);
 expect(frames[0]).toMatchObject({from:"task",to:"runner"});
 expect(frames[1]).toMatchObject({from:"runner",to:"grade"});
 expect(frames[2]).toMatchObject({from:"grade",to:"runner"});
});
test("a unique saved Self-Debug execution supplies code and output only at its observed result",()=>{
 const r=run([e("request","request_input",0),e("result","python_execution",2)]);
 r.taskMap!.selfDebugTurns=[{call:"call-a",request:[],code:"saved_code()",stdout:"saved stdout",stderr:""}] as NonNullable<Run["taskMap"]>["selfDebugTurns"];
 const frames=atlasTimeline(r);
 expect(eventChannels(frames[0],[frames[0].event],r).stdout).toBeUndefined();
 expect(eventChannels(frames[1],frames.map(f=>f.event),r)).toMatchObject({code:{text:"saved_code()"},stdout:{text:"saved stdout"}});
 r.events.push(e("other","python_execution",3));
 expect(eventChannels(frames[1],frames.map(f=>f.event),r).stdout).toBeUndefined();
});
