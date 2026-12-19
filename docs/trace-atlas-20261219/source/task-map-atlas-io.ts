import type {Run,TraceEvent} from "./trace-dashboard-data";
import {harnessPhases,type AtlasFrame} from "./task-map-atlas-data";
import {eventChannels} from "./task-map-atlas-activity";

export type IOBlock={id:string;kind:"instruction"|"message"|"history"|"feedback"|"tools"|"code"|"file"|"action"|"reason";label:string;text:string;language?:string};
export type IOSide={event?:TraceEvent;raw?:string;blocks:IOBlock[];source:string;partial:boolean;state:"recorded"|"prepared"|"missing"|"waiting"};
export type CallIO={call:string|null;ordinal:number|null;input:IOSide;output:IOSide;fields:string[]};
const stringify=(value:unknown)=>typeof value==="string"?value:JSON.stringify(value,null,2)??"";
const object=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==="object"&&!Array.isArray(value);

/** Decode only explicit API fields. Every source remains available in raw form. */
export function requestBlocks(raw:string):IOBlock[]{
 let value:unknown;try{value=JSON.parse(raw);}catch{return [{id:"input",kind:"message",label:"전송한 입력",text:raw}];}
 const blocks:IOBlock[]=[];
 const add=(kind:IOBlock["kind"],label:string,text:unknown)=>blocks.push({id:"input-"+blocks.length,kind,label,text:stringify(text)});
 let input:unknown=value;
 if(object(value)){
   if(typeof value.instructions==="string")add("instruction","Runner 기본 지시",value.instructions);
   input=value.input??value.messages;
   if(input===undefined&&!Array.isArray(value.tools))add("message","전송한 입력",value);
 }
 const message=(item:unknown,index:number)=>{
   if(!object(item)){add("message",`${index+1} · 입력`,item);return;}
   if(item.type==="function_call_output"||item.type==="mcp_call_output"||item.role==="tool"){add("feedback",`${index+1} · 도구 실행 결과`,item.output??item.content??item);return;}
   if(item.type==="function_call"){add("history",`${index+1} · 이전 도구 호출`,{name:item.name,arguments:item.arguments,call_id:item.call_id});return;}
   if(item.type==="reasoning"){
     const summaries=Array.isArray(item.summary)?item.summary.filter(object).map(s=>typeof s.text==="string"?s.text:"").filter(Boolean):[];
     if(summaries.length)add("history",`${index+1} · 이전 공식 요약`,summaries.join("\n"));
     return; // Encrypted reasoning is not treated as readable text.
   }
   const role=String(item.role??"user"),kind:IOBlock["kind"]=role==="system"||role==="developer"?"instruction":role==="assistant"?"history":"message";
   const label=role==="system"||role==="developer"?"기본 지시":role==="assistant"?"이전 Model 응답":"사용자 입력";
   const content=item.content??item.text??item;
   const text=Array.isArray(content)?content.map(p=>object(p)&&typeof p.text==="string"?p.text:stringify(p)).join("\n"):stringify(content);
   if(role==="user"){
     let composed:unknown;try{composed=JSON.parse(text);}catch{/* Plain user text remains unchanged. */}
     if(object(composed)&&["task","instruction","context","trajectory","operations","feedback","previous_code"].some(key=>key in composed)){
       const names:Record<string,[IOBlock["kind"],string]>={task:["message","과제 정보"],instruction:["instruction","이 요청의 지시"],context:["history","현재 작업 상태"],trajectory:["history","이전 실행 이력"],operations:["tools","사용 가능한 작업"],feedback:["feedback","실행 결과·오류"],previous_code:["history","기존 코드"]};
       for(const [key,part] of Object.entries(composed)){const [partKind,name]=names[key]??["message",key];add(partKind,`${index+1} · ${name}`,part);}
       return;
     }
   }
   add(kind,`${index+1} · ${label}`,text);
 };
 if(typeof input==="string")add("message","전송한 사용자 입력",input);
 else if(Array.isArray(input))input.forEach(message);
 else if(input!==undefined)add("message","전송한 입력",input);
 if(object(value)&&Array.isArray(value.tools)&&value.tools.length)add("tools",`사용 가능한 도구 · ${value.tools.length}개`,value.tools);
 return blocks;
}
export function responseBlocks(raw:string):IOBlock[]{
 let value:unknown;try{value=JSON.parse(raw);}catch{value=raw;}
 const blocks:IOBlock[]=[];
 const add=(kind:IOBlock["kind"],label:string,text:unknown,language?:string)=>blocks.push({id:"output-"+blocks.length,kind,label,text:stringify(text),language});
 const text=(source:string)=>{
   let structured:unknown;try{structured=JSON.parse(source);}catch{/* Plain response. */}
   if(object(structured)){structuredOutput(structured);return;}
   const pattern=/```([^\n`]*)\n([\s\S]*?)```/g;let cursor=0;let found=false;
   for(const match of source.matchAll(pattern)){
     found=true;const before=source.slice(cursor,match.index);if(before.trim())add("message","Model 응답",before);
     const language=match[1].trim();add("code",language?`생성 코드 · ${language}`:"생성 코드",match[2],language||undefined);cursor=match.index!+match[0].length;
   }
   if(!found||source.slice(cursor).trim())add("message","Model 응답",found?source.slice(cursor):source);
 };
 const structuredOutput=(item:Record<string,unknown>)=>{
   const action=object(item.action)?item.action:item;
   if(typeof item.thought==="string")add("reason","공개 행동 설명 · Thought",item.thought);
   if(typeof item.reason==="string")add("reason","공개 행동 설명 · reason",item.reason);
   let created=false;
   for(const key of ["code","python_code","python"]){if(typeof action[key]==="string"){add("code",typeof action.path==="string"?`생성 코드 · ${action.path}`:"생성 코드",action[key],"python");created=true;}}
   for(const key of ["requirements","requirements_txt"]){if(typeof action[key]==="string"){add("file","생성 내용 · requirements.txt",action[key],"text");created=true;}}
   if(Array.isArray(action.files))for(const file of action.files)if(object(file)&&typeof file.content==="string"){add("file",`생성 파일 · ${String(file.path??file.name??"이름 미기록")}`,file.content);created=true;}
   if(object(action.files))for(const [path,content] of Object.entries(action.files))if(typeof content==="string"){add("file","생성 파일 · "+path,content);created=true;}
   const tool=action.tool??action.type??action.name;
   if(typeof tool==="string"&&tool){const args={...action};for(const key of ["code","python_code","python","requirements","requirements_txt","files","thought","reason"])delete args[key];add("action","선택한 행동 · "+tool,args);}
   else if(object(item.action)){
     for(const [name,value] of Object.entries(action))if(!["code","python_code","python","requirements","requirements_txt","files","path"].includes(name))add("action","선택한 행동 · "+name,value);
   }
   else if(!created)add("message","Model이 생성한 응답",item);
 };
 if(object(value)&&Array.isArray(value.output)){
   for(const item of value.output){if(!object(item))continue;
     if(item.type==="message"&&Array.isArray(item.content))for(const content of item.content){
       if(object(content)&&typeof content.text==="string")text(content.text);
       else if(object(content)&&typeof content.refusal==="string")add("message","반환된 거절 응답",content.refusal);
     }
     if(item.type==="function_call"||item.type==="custom_tool_call"||item.type==="mcp_call"){
       let args:unknown=item.arguments??item.input;try{if(typeof args==="string")args=JSON.parse(args);}catch{/* Preserve non-JSON tool input. */}
       if(object(args))structuredOutput({...args,tool:item.name??item.type,call_id:item.call_id});
       else add("action",`생성한 도구 호출 · ${String(item.name??item.type)}`,{name:item.name,arguments:args,call_id:item.call_id});
     }else if(typeof item.type==="string"&&/_(call|action)$/.test(item.type))add("action","도구 동작 · "+item.type,item);
   }
 }else if(object(value))structuredOutput(value);
 else if(typeof value==="string")text(value);
 else add("message","Model 응답",value);
 return blocks;
}

/** Resolve one call using only events visible at the current replay cursor. */
export function callIO(run:Run,frames:AtlasFrame[],cursor:number):CallIO{
 const visible=frames.slice(0,cursor+1),current=frames[cursor]?.event;
 const requests=visible.filter(f=>f.event.kind==="request_input"),call=current?.call??requests.at(-1)?.event.call??null;
 const calls=[...new Set(requests.map(f=>f.event.call).filter(Boolean))];
 const same=visible.filter(f=>f.event.call===call&&!!call);
 const rank=(e:TraceEvent)=>(e.body?.parts.input?50:0)+(e.body?.parts.instructions?20:0)+(e.wireRequests?.length?10:0);
 const request=same.filter(f=>f.event.kind==="request_input").sort((a,b)=>rank(b.event)-rank(a.event))[0];
 const prepared=[...(call?same:requests.length?[]:visible.filter(f=>!f.event.call))].reverse().find(f=>f.event.kind==="instruction_delivery"||f.event.kind==="request_composition");
 const input:IOSide={event:request?.event??prepared?.event,blocks:[],source:"",partial:false,state:request?"missing":prepared?"prepared":"waiting"};
 const fields=run.taskMap?.firstHandoff?.call===call?run.taskMap.firstHandoff.fields:[];
 if(request){
   const event=request.event,part=event.body?.parts.input??event.body?.parts.instructions;
   const wire=event.wireRequests?.length===1?event.wireRequests[0]:undefined;
   if(wire?.payload){input.raw=wire.payload;input.source=`${event.source} · L${event.line} · 전송 기록`;}
   else if(part){input.raw=part.text;input.partial=part.omittedAt!=null;input.source=`${event.source} · L${event.line}`;}
   else{
     const turns=run.taskMap?.selfDebugTurns?.filter(t=>t.call===call)??[];
     const react=run.reactTrace?.steps.filter(s=>s.callId===call)??[];
     if(turns.length===1){input.raw=JSON.stringify({input:turns[0].request});input.source="보존된 요청 메시지 배열";}
     else if(react.length===1){input.raw=react[0].request;input.source="보존된 ReAct 요청";}
   }
   if(input.raw!==undefined){input.blocks=requestBlocks(input.raw);input.state="recorded";
     if(!wire?.payload){const system=event.body?.parts.system,instructions=event.body?.parts.instructions;
       if(system&&!input.blocks.some(b=>b.kind==="instruction"&&b.text===system.text))input.blocks.unshift({id:"system",kind:"instruction",label:"기본 지시 · 별도 기록",text:system.text});
       if(instructions&&instructions!==part&&!input.blocks.some(b=>b.kind==="instruction"&&b.text===instructions.text))input.blocks.unshift({id:"instructions",kind:"instruction",label:"추가 지시 · 별도 기록",text:instructions.text});
       input.partial=input.partial||system?.omittedAt!=null||instructions?.omittedAt!=null;
     }
   }
 }else if(prepared){
   const part=prepared.event.body?.parts.input??prepared.event.body?.parts.instructions;
   if(part){input.raw=part.text;input.blocks=requestBlocks(part.text);input.partial=part.omittedAt!=null;input.source=`${prepared.event.source} · L${prepared.event.line}`;}
 }
 const candidates=same.filter(f=>f.event.kind==="model_response");
 const score=(e:TraceEvent)=>e.body?.parts.output?50+(e.body.parts.output.omittedAt?0:20)+Math.min(e.body.parts.output.text.length,100000)/100000:0;
 const response=candidates.sort((a,b)=>score(b.event)-score(a.event))[0];
 const output:IOSide={event:response?.event,blocks:[],source:"",partial:false,state:response?"missing":"waiting"};
 if(response){
   const part=eventChannels(response,visible.map(f=>f.event),run).output;
   if(part){output.raw=part.text;output.partial=part.omittedAt!=null;output.source=`${response.event.source} · L${response.event.line}`;output.blocks=responseBlocks(part.text);output.state="recorded";}
   else{
     const turns=run.taskMap?.selfDebugTurns?.filter(t=>t.call===call&&typeof t.code==="string")??[];
     const react=run.reactTrace?.steps.filter(s=>s.callId===call)??[];
     if(turns.length===1){output.blocks=[{id:"saved-code",kind:"code",label:"보존된 생성 코드",text:turns[0].code!,language:"python"}];output.source="호출에 연결된 생성 코드 · 응답 전문 없음";output.partial=true;output.state="recorded";}
     else if(react.length===1){output.raw=react[0].response;output.blocks=responseBlocks(react[0].response);output.source="보존된 ReAct 응답";output.state="recorded";}
   }
 }
 return {call,ordinal:call?calls.indexOf(call)>=0?calls.indexOf(call)+1:null:null,input,output,fields};
}

export function harnessFlow(run:Run,frames:AtlasFrame[],cursor:number){
 const phases=harnessPhases(run),seen=frames.slice(0,cursor+1);
 const calls=[...new Set(seen.filter(f=>f.event.kind==="request_input").map(f=>f.event.call))];
 const match=(frame:AtlasFrame)=>{
   const e=frame.event;
   if(frame.role==="memory")return /기억|검색|memory|retriev/i;
   if(e.kind==="request_input"||e.kind==="instruction_delivery"||e.kind==="request_composition"){
     const next=/다음 요청|수정 요청|next|revis|repair/i;
     return calls.indexOf(e.call)>0&&phases.some(p=>next.test(p))?next:/입력|input/i;
   }
   if(e.kind==="react_thought")return /설명|추론|thought|reason/i;
   if(e.kind==="attachment"||e.kind==="execution_result"||frame.dock?.done&&!frame.dock.span.op.startsWith("workspace_")||e.kind==="python_execution")return /관측|결과|피드백|observ|feedback/i;
   if(frame.dock&&!frame.dock.done&&!frame.dock.span.op.startsWith("workspace_")||e.kind==="python_start")return /실행|execute|python|도구/i;
   if(e.kind==="model_response"||e.kind==="model_action"||e.kind==="response_received")return /코드 생성|행동 선택|행동 설명|generat|action|thought/i;
   return null;
 };
 const links=phases.map(phase=>{const f=[...seen].reverse().find(frame=>match(frame)?.test(phase));return {label:phase,event:f?.event.id};});
 const current=[...seen].reverse().map(frame=>{const rule=match(frame);return rule?phases.findIndex(p=>rule.test(p)):-1;}).find(i=>i>=0)??-1;
 return {steps:links,current,declared:!!run.taskMap?.architecture?.phases?.length};
}
