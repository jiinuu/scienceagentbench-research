import type {Run,TraceEvent} from "./trace-dashboard-data";
import type {AtlasFrame} from "./task-map-atlas-data";
import {callIO} from "./task-map-atlas-io";
import {eventChannels} from "./task-map-atlas-activity";

export type TransferSelection={source:string;target:string;label:string;event?:string;internal?:boolean};
export type JourneyStep={label:string;source:string;target:string;event?:string;basis:string};
export function transferFrame(frames:AtlasFrame[],cursor:number,source:string,target:string){return [...frames.slice(0,cursor+1)].reverse().find(f=>f.from===source&&f.to===target);}
const execStart=(f?:AtlasFrame)=>f?.event.kind==="python_start"||f?.dock?.span.op==="execute_python"&&!f.dock.done;
const execEnd=(f?:AtlasFrame)=>f?.event.kind==="python_execution"||f?.dock?.span.op==="execute_python"&&f.dock.done;
/** ID evidence first; timestamps constrain availability, never establish causation. */
export function codeJourney(run:Run,frames:AtlasFrame[],cursor:number):{call:string|null;steps:JourneyStep[];codeMatch:"exact"|"different"|"unavailable"}{
 const seen=frames.slice(0,cursor+1),ids=new Set(seen.map(f=>f.event.id)),current=frames[cursor]?.event;
 const request=[...seen].reverse().find(f=>f.event.kind==="request_input"&&(!current?.call||current.call===f.event.call));
 const feedback=run.feedback.filter(f=>ids.has(f.attachment)&&f.origin&&ids.has(f.origin));
 const incoming=feedback.filter(f=>{
  const attachment=seen.find(s=>s.event.id===f.attachment);
  return !!request&&(attachment?.event.call===request.event.call||request.event.links.includes(f.attachment)||attachment?.event.links.includes(request.event.id));
 });
 const focus=execStart(frames[cursor])||execEnd(frames[cursor])?frames[cursor]:null;
 const incomingOrigin=incoming.length===1?seen.find(s=>s.event.id===incoming[0].origin):undefined;
 const call=focus?.event.call??incomingOrigin?.event.call??current?.call??request?.event.call??null;
 const callFrames=seen.filter(f=>!!call&&f.event.call===call);
 const starts=callFrames.filter(execStart);
 const start=focus&&execStart(focus)?focus:focus?.dock?seen.find(f=>f.event.id===focus.dock!.span.start):focus?starts.find(s=>focus.event.links.includes(s.event.id)):starts.length===1?starts[0]:undefined;
 const ends=start?callFrames.filter(f=>execEnd(f)&&(f.event.links.includes(start.event.id)||start.dock?.span.end===f.event.id)):[];
 const endsWithoutStart=callFrames.filter(execEnd);
 const end=ends.length===1?ends[0]:!starts.length&&endsWithoutStart.length===1?endsWithoutStart[0]:undefined;
 const execution=start??(!starts.length?end:undefined);
 const responseCandidates=callFrames.filter(f=>f.event.kind==="model_response");
 const beforeExecution=responseCandidates.filter(f=>!execution||seen.indexOf(f)<=seen.indexOf(execution));
 const response=beforeExecution.find(f=>execution?.event.links.includes(f.event.id))??beforeExecution.sort((a,b)=>(b.event.body?.parts.output?.text.length??0)-(a.event.body?.parts.output?.text.length??0))[0];
 const toolOrigins=callFrames.filter(f=>f.event.kind==="tool"||f.event.kind==="tool_observation");
 const outgoing=feedback.filter(f=>f.origin===end?.event.id||!!end&&starts.length===1&&toolOrigins.length===1&&f.origin===toolOrigins[0].event.id);
 // A tool record with the same call is a weaker bridge than an execution ID.
 const delivery=outgoing.length===1?outgoing[0]:incoming.length===1&&incomingOrigin?.event.call===call?incoming[0]:undefined;
 const attachment=delivery?seen.find(f=>f.event.id===delivery.attachment):undefined;
 const destination=attachment?seen.filter(f=>f.event.kind==="request_input"&&(f.event.links.includes(attachment.event.id)||attachment.event.links.includes(f.event.id)||!!attachment.event.call&&f.event.call===attachment.event.call)):[];
 const next=destination.length===1?destination[0]:undefined;
 const generated=response?callIO(run,frames,frames.indexOf(response)).output:undefined;
 const actual=execution?eventChannels(execution,seen.map(f=>f.event),run).code:undefined;
 const codes=generated?.blocks.filter(b=>b.kind==="code")??[];
 const codeMatch=!generated?.partial&&codes.length===1&&actual&&!actual.omittedAt?codes[0].text===actual.text?"exact":"different":"unavailable";
 return {call,codeMatch,steps:[
  {label:"Model 생성",source:"model",target:"runner",event:response?.event.id,basis:response?"응답 사건":"응답 연결 미확인"},
  {label:"Runner → 실행",source:"runner",target:"work",event:execution?.event.id,basis:start?starts.length>1?"실행 ID 선택":"호출·실행 ID":execution?"실행 코드 기록 · 시작 사건 미수집":"실행 연결 미확인"},
  {label:"실행 결과",source:"work",target:"runner",event:end?.event.id,basis:end?"시작·종료 ID":"종료 기록 대기·미확인"},
  {label:"다음 요청 반영",source:"runner",target:"model",event:next?.event.id,basis:next?delivery?.origin===end?.event.id?"결과 ID → 요청 ID":"도구 결과 ID → 요청 ID":"전달 연결 대기·미확인"},
 ]};
}
export function feedbackAtRequest(run:Run,seen:AtlasFrame[],request:TraceEvent){
 const ids=new Set(seen.map(f=>f.event.id));
 return run.feedback.filter(f=>ids.has(f.attachment)&&f.origin&&ids.has(f.origin)).filter(f=>{
  const a=seen.find(s=>s.event.id===f.attachment)!.event;
  return a.call===request.call||a.links.includes(request.id)||request.links.includes(a.id);
 }).map(f=>({link:f,origin:seen.find(s=>s.event.id===f.origin)!,attachment:seen.find(s=>s.event.id===f.attachment)!}));
}
