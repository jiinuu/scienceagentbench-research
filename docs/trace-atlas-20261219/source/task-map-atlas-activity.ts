import type {Run,TraceEvent} from "./trace-dashboard-data";
import {dockerNames} from "./task-map-docker";
import {normalizePath,type AtlasStep} from "./task-map-atlas-contents";
import {roomRole,type AtlasCell,type AtlasFrame,type AtlasRole} from "./task-map-atlas-data";

export type LitFile={path:string;role:AtlasRole;room?:string;event:string;label:string};
export type LitStep={start:string;end?:string;room?:string;role:AtlasRole;event:string;operation:string;state:"running"|"result"|"transfer"};
export type PlaybackActivity={event?:string;actor:string;target:string;verb:string;operation:string;files:LitFile[];steps:LitStep[];origins:string[]};
const names:Record<AtlasRole,string>={task:"태스크 폴더",runner:"Runner",model:"Model",work:"작업 Docker",grade:"평가 환경",replay:"Replay Docker",memory:"기억·검색",submission:"제출물",logs:"수집 로그"};
const fileOps=new Set(["read_file","write_file","execute_python","copy_file","mount","file_read","file_write"]);
const readOps=new Set(["read_file","file_read"]),writeOps=new Set(["write_file","file_write"]);
export function isActivityFrame(frame:AtlasFrame){return fileOps.has(frame.dock?.span.op??String(frame.event.details.operation??frame.event.details.tool_name??""));}
function verb(operation:string,result:boolean){return readOps.has(operation)?result?"파일 읽기 결과 반환":"파일 읽기 요청":operation==="execute_python"?result?"코드 실행 결과 반환":"코드 실행 요청":writeOps.has(operation)?result?"파일 저장 결과 반환":"파일 저장 요청":operation==="mount"?"파일·폴더 연결":operation==="copy_file"?"파일 복사":dockerNames[operation]??operation;}
export function fileLights(files:LitFile[],path:string,role:AtlasRole,room?:string){return files.find(f=>normalizePath(f.path)===normalizePath(path)&&f.role===role&&(!room||f.room===room));}
export function cellLight(activity:PlaybackActivity,cell:AtlasCell|null){return cell?activity.steps.find(s=>s.operation==="execute_python"&&[s.start,s.end,s.event].some(id=>id===cell.event.id||id===cell.start.id)):undefined;}

/** Highlights follow recorded boundaries or verified request composition, not code mentions. */
export function playbackActivity(run:Run,frames:AtlasFrame[],cursor:number):PlaybackActivity{
  const seen=frames.slice(0,cursor+1),ids=new Set(seen.map(f=>f.event.id)),frame=frames[cursor],event=frame?.event;
  const result:PlaybackActivity={event:event?.id,actor:frame?names[frame.from]:"Runner",target:frame?names[frame.to]:"",verb:frame?.label??"기록 대기",operation:"",files:[],steps:[],origins:[]};
  if(!frame||!event)return result;
  const addStep=(step:AtlasStep,room:string,role:AtlasRole,ref:string,state:LitStep["state"])=>{
    if(!result.steps.some(s=>s.start===step.start))result.steps.push({start:step.start,end:step.end,room,role,event:ref,operation:step.op,state});
    if(step.path&&fileOps.has(step.op))result.files.push({path:step.path,role,room,event:ref,label:state==="transfer"?"결과 전달":state==="result"?"결과 수신":readOps.has(step.op)?"읽는 중":step.op==="execute_python"?"실행 중":"저장 중"});
  };
  // A closed span is lit only at its result event. Open spans remain lit in between.
  for(const room of run.taskMap?.dockerRooms??[])for(const step of room.steps){
    if(!fileOps.has(step.op))continue;
    if(ids.has(step.start)&&!ids.has(step.end))addStep(step,room.container,roomRole(room),step.start,"running");
    else if(event.id===step.end)addStep(step,room.container,roomRole(room),step.end,"result");
  }
  const op=frame.dock?.span.op??String(event.details.operation??event.details.tool_name??event.details.tool??"");
  result.operation=op;
  if(frame.dock){
    const done=frame.dock.done,role=roomRole(frame.dock.room);
    result.actor=done?names[role]+" · "+(dockerNames[op]??op):"Runner";result.target=done?"Runner":names[role];result.verb=verb(op,done);
  }else if(fileOps.has(op)){
    const done=event.recordedKind==="span_end"||event.kind.endsWith("_end")||event.kind==="python_execution";
    result.actor=typeof event.details.actor==="string"?event.details.actor:done?names[frame.role]:"Runner";
    result.target=done?"Runner":names[frame.role];result.verb=verb(op,done);
    for(const field of ["path","file_path","source_path","target_path","destination_path"]){const path=event.details[field];if(typeof path!=="string")continue;
      const declared=run.taskMap?.files.find(f=>normalizePath(f.path)===normalizePath(path));
      result.files.push({path,role:declared?"task":frame.role,event:event.id,label:done?"결과 수신":readOps.has(op)?"읽는 중":op==="execute_python"?"실행 중":"사용 중"});
    }
  }
  if(!frame.dock&&(event.kind==="python_start"||event.kind==="python_execution")){
    result.operation="execute_python";result.actor=event.kind==="python_start"?"Runner":names[frame.role];result.target=event.kind==="python_start"?names[frame.role]:"Runner";result.verb=event.kind==="python_start"?"코드 실행 요청":"코드 실행 결과 반환";
    const start=event.kind==="python_start"?event.id:seen.find(f=>event.links.includes(f.event.id)&&f.event.kind==="python_start")?.event.id??event.id;
    result.steps.push({start,end:event.kind==="python_execution"?event.id:undefined,role:frame.role,event:event.id,operation:"execute_python",state:event.kind==="python_start"?"running":"result"});
  }
  if(event.kind==="request_input"||event.kind==="instruction_delivery"||event.kind==="request_composition"){
    result.actor="Runner";result.target=event.kind==="request_input"?"Model":"요청 입력";result.verb=event.kind==="request_input"?"실제 요청 전송":event.kind==="instruction_delivery"?"지시·자료 전달 확인":"요청 입력 구성";
    const proof=run.taskMap?.instructionDelivery?.calls.find(c=>c.call===event.call);
    for(const part of run.taskMap?.instructionDelivery?.parts??[]){
      const check=proof?.checks.find(c=>c.partId===part.id);
      if(!check||!check.actual||["missing","mismatch","unverified","not_found"].includes(check.status))continue;
      const exact=(run.taskMap?.files??[]).filter(f=>normalizePath(f.path)===normalizePath(part.id)||normalizePath(f.path)===normalizePath(part.label));
      // These scopes name files in the collector's explicit public-input namespace.
      const scoped=part.scope==="complete_file"||part.scope==="header_only"?(run.taskMap?.files??[]).filter(f=>f.role==="input"&&[part.id,part.label].includes(f.path.split("/").at(-1)!)):[];
      const matches=exact.length?exact:scoped;
      if(matches.length===1)result.files.push({path:matches[0].path,role:"task",event:event.id,label:event.kind==="request_input"?part.scope==="header_only"?"열 이름 전달":"요청에 포함":"요청 구성에 사용"});
    }
  }
  if(event.kind==="attachment"){
    result.actor="Runner";result.target="Model";result.verb="이전 실행 결과를 다음 요청에 포함";
    result.origins=(run.feedback??[]).filter(f=>f.attachment===event.id&&f.origin&&ids.has(f.origin)).map(f=>f.origin!);
    for(const origin of result.origins){const source=seen.find(f=>f.event.id===origin);if(!source)continue;
      if(source.dock)addStep(source.dock.span,source.dock.room.container,roomRole(source.dock.room),event.id,"transfer");
      else if(source.event.kind==="python_execution")result.steps.push({start:source.event.id,end:source.event.id,role:source.role,event:event.id,operation:"execute_python",state:"transfer"});
    }
  }
  return result;
}

export function eventAtCursor(frames:AtlasFrame[],cursor:number,id:string){return frames.slice(0,cursor+1).find(f=>f.event.id===id);}
/** End events may carry input/code from their own start, never future output. */
export function eventChannels(frame:AtlasFrame,seen:TraceEvent[],run?:Run){
  const event=frame.event,span=frame.dock?.span;
  const start=span?seen.find(e=>e.id===span.start):seen.find(e=>event.links.includes(e.id)&&(e.recordedKind==="span_start"||e.kind==="python_start"));
  const input={...start?.body?.parts,...event.body?.parts};
  const done=frame.dock?frame.dock.done:event.kind!=="python_start"&&event.recordedKind!=="span_start";
  const execution=run?.reactTrace?.steps.flatMap(s=>s.executions).find(x=>x.id===event.id);
  const turns=run?.reactTrace?.steps.filter(s=>s.callId===event.call)??[];
  const response=event.kind==="model_response"?(turns.find(s=>s.sourceEvent===event.id||s.responseId===event.details.response_id)??(turns.length===1&&run?.events.filter(e=>e.kind==="model_response"&&e.call===event.call).length===1?turns[0]:undefined)):undefined;
  const savedTurns=run?.taskMap?.selfDebugTurns?.filter(t=>t.call===event.call)??[];
  const saved=done&&event.kind==="python_execution"&&savedTurns.length===1&&run?.events.filter(e=>e.kind==="python_execution"&&e.call===event.call).length===1?savedTurns[0]:undefined;
  const recorded=(value:string|undefined)=>value===undefined?undefined:{text:value,chars:value.length,omittedAt:null};
  const fallback=span?.code.length?span.code.join("\n"):undefined;
  return {input:input.input,system:input.system,instructions:input.instructions,code:input.code??recorded(execution?.code)??recorded(saved?.code)??(fallback?{text:fallback,chars:fallback.length,omittedAt:"end" as const}:undefined),
    stdout:done?(event.body?.parts.stdout??recorded(execution?.stdout)??recorded(saved?.stdout)??(span?.stdoutChars===0?{text:"",chars:0,omittedAt:null}:span?.preview?.length?{text:span.preview.join("\n"),chars:span.stdoutChars??0,omittedAt:"end" as const}:undefined)):undefined,
    stderr:done?(event.body?.parts.stderr??recorded(execution?.stderr)??recorded(saved?.stderr)??(span?.stderrChars===0?{text:"",chars:0,omittedAt:null}:undefined)):undefined,
    output:done?event.body?.parts.output??recorded(execution?.result)??recorded(response?.response):undefined};
}
