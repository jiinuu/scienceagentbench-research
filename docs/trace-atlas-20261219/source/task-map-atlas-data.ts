import {elapsed,logLabel,type Run,type TraceEvent} from "./trace-dashboard-data";
import {dockerIndex,type DockEvent} from "./task-map-docker";
export type AtlasRole="task"|"runner"|"model"|"work"|"submission"|"replay"|"grade"|"memory"|"logs";
export type AtlasNode={id:string;role:AtlasRole;label:string;detail:string;recorded:boolean;source:string;parent?:string;runtime?:string};
export type AtlasFrame={event:TraceEvent;role:AtlasRole;from:AtlasRole;to:AtlasRole;label:string;at:number|null;dock?:DockEvent};
export function roomRole(room:DockEvent["room"]):AtlasRole{
  const purpose=(room.purpose??"").toLowerCase();
  if(/evaluat|verifier|scor|채점|평가/.test(purpose))return "grade";
  if(/replay|reproduc|재실행/.test(purpose))return "replay";
  return "work";
}
const text=(value:unknown)=>typeof value==="string"?value:"";
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
export function roleFor(event:TraceEvent):AtlasRole{
  if(["model_response","model_error","response_received","response_retrieval","transport_attempt"].includes(event.kind)||event.kind.startsWith("stream_"))return "model";
  if(["request_input","instruction_delivery","request_composition","attachment"].includes(event.kind))return "runner";
  const key=[event.kind,event.stage,text(event.details.tool_name),text(event.details.operation)].join(" ").toLowerCase();
  if(/replay|reproducibility/.test(key))return "replay";
  if(/evaluat|verifier|score|grade/.test(key))return "grade";
  if(/submission|submission_frozen|candidate_selection|artifact_snapshot|artifact_persist/.test(key))return "submission";
  if(/embedding_call|memory|retriev.*memor|memor.*retriev/.test(key))return "memory";
  if(/python|workspace|execution_result|tool_observation/.test(key))return "work";
  if(/request|instruction_delivery|attachment|feedback|react_thought|model_action|controller|plan|search_stop|state_transition/.test(key)&&event.kind!=="model_response")return "runner";
  if(/model_response|model_error|response_received|stream_|transport|response_retrieval/.test(key))return "model";
  if(/trial_config|run_start|task_input|prepare/.test(key))return "task";
  return "logs";
}
export function atlasTimeline(run:Run):AtlasFrame[]{
  const docker=dockerIndex(run);
  return run.events.map((event,index)=>({event,index})).sort((a,b)=>
    (a.event.offsetMs??Infinity)-(b.event.offsetMs??Infinity)||a.index-b.index).map(({event})=>{
    const dock=docker.get(event.id),role=dock?roomRole(dock.room):roleFor(event);
    let from:AtlasRole=role,to:AtlasRole=role;
    if(dock){from=dock.done?role:"runner";to=dock.done?"runner":role;}
    else if(event.kind==="instruction_delivery"&&event.details.time_basis==="original_preflight"){from="task";to="runner";}
    else if(event.kind==="request_input"||event.kind==="instruction_delivery"){from="runner";to="model";}
    else if(event.kind==="model_response"||event.kind==="model_error"){from="model";to="runner";}
    else if(event.kind==="attachment"){
      const link=run.feedback.find(f=>f.attachment===event.id),origin=run.events.find(e=>e.id===link?.origin);
      const originDock=origin?docker.get(origin.id):undefined;
      from=originDock?roomRole(originDock.room):origin?roleFor(origin):"logs";to="runner";
    }else if(event.kind==="python_start"||event.kind==="python_execution"){
      from=event.kind==="python_start"?"runner":role;to=event.kind==="python_start"?role:"runner";
    }else if(role==="work"){
      const start=event.recordedKind==="span_start";
      from=start?"runner":"work";to=start?"work":"runner";
    }else if(role==="submission"){from="work";to="submission";}
    else if(role==="replay"){from="submission";to="replay";}
    else if(role==="grade"){from="submission";to="grade";}
    const label=dock?`${dock.span.op} · ${dock.done?"결과":"시작"}`:logLabel(event).replace(/Luna/g,"Model");
    return {event,role,from,to,label,at:positive(event.offsetMs)?event.offsetMs:null,dock};
  });
}
export const harnessName=(run:Run)=>({"sab-self-debug":"Self-Debug","react":"ReAct","react-run-memory":"ReAct · 실행기억","v3":"V3 실행 루프","baseline":"Baseline","datawiseagent":"DatawiseAgent"}[run.condition.harness??""]??run.condition.harness??"하네스 미기록");
export function atlasNodes(run:Run):AtlasNode[]{
  const map=run.taskMap,rooms=map?.dockerRooms??[];
  const observed=new Set(run.events.map(roleFor));
  const roomRoles=new Set(rooms.map(roomRole)),workRooms=rooms.filter(r=>roomRole(r)==="work");
  const docker=map?.workspace?.toLowerCase().includes("docker")||rooms.length>0||run.events.some(e=>e.kind==="docker_attestation");
  const source="실행 로그·태스크 메타데이터";
  const nodes:AtlasNode[]=[
    {id:"task",role:"task",label:map?.name??run.task??"태스크",detail:map?`${map.files.length}개 파일 · 역할별 구분`:"파일 목록 미등록",recorded:!!map||observed.has("task"),source},
    {id:"runner",role:"runner",label:"Runner",detail:"입력 준비 · 도구 실행 · 결과 전달",recorded:observed.has("runner"),source},
    {id:"model",role:"model",label:"Model",detail:"응답 · 생성 코드 · 도구 선택",recorded:observed.has("model"),source},
    {id:"work",role:"work",label:docker?"작업 Docker":map?.workspace??"작업 환경",detail:workRooms.length?`${workRooms.length}개 컨테이너 기록`:docker?"Docker 연결 기록":"환경 종류·격리 미확인",recorded:observed.has("work")||!!workRooms.length,source,runtime:docker?"Docker":map?.workspace??undefined},
    {id:"submission",role:"submission",label:"제출물",detail:run.submission?"선택한 파일·해시":"제출 기록 미확인",recorded:observed.has("submission")||!!run.submission,source},
    {id:"logs",role:"logs",label:"수집 로그",detail:`${run.events.length.toLocaleString()}개 사건 · 원본 연결`,recorded:!!run.events.length,source},
  ];
  if(map?.evaluation||observed.has("grade")||roomRoles.has("grade"))nodes.push({id:"grade",role:"grade",label:map?.evaluation?.isolated?"평가 Docker":"평가 환경",detail:map?.evaluation?.isolated?"작업 환경과 별도 격리":"격리 여부 미확인",recorded:observed.has("grade")||!!map?.evaluation||roomRoles.has("grade"),source});
  if(observed.has("replay")||map?.evaluation?.replay||roomRoles.has("replay"))nodes.push({id:"replay",role:"replay",label:"Replay",detail:observed.has("replay")?"재실행 사건 기록":roomRoles.has("replay")?"컨테이너 명세 있음":"결과 자료 · 시각 미등록",recorded:observed.has("replay")||roomRoles.has("replay"),source});
  if(observed.has("memory"))nodes.push({id:"memory",role:"memory",label:"기억·검색",detail:"관측된 기억·조회 기록",recorded:true,source});
  // An explicitly supplied architecture takes precedence; do not infer its edges.
  for(const node of map?.architecture?.nodes??[]){
    const known=nodes.find(n=>n.id===node.id);
    if(known)Object.assign(known,node,{source:node.source??"등록된 구조 명세"});
    else nodes.push({...node,detail:node.detail??"등록된 구성요소",recorded:node.recorded??false,source:node.source??"등록된 구조 명세"});
  }
  const model=nodes.find(n=>n.id==="model");if(model){model.label="Model";model.detail="응답 · 생성 코드 · 도구 선택";model.parent="agent-harness";}
  return nodes;
}
export function harnessPhases(run:Run){
  const kinds=new Set(run.events.map(e=>e.kind)),name=harnessName(run).toLowerCase();
  if(run.taskMap?.architecture?.phases?.length)return run.taskMap.architecture.phases;
  if(name.includes("react")||run.reactTrace)return ["입력",...(run.events.some(e=>roleFor(e)==="memory")?["기억 조회"]:[]),"행동 설명","도구 실행","관측","다음 요청"];
  if(name.includes("self")||name.includes("b1")||name.includes("b2")||name.includes("b3"))return ["입력","코드 생성","Python 실행","결과 확인","수정 요청"];
  if(name.includes("baseline"))return ["입력","코드 생성","실행","제출"];
  return ["입력",...(kinds.has("plan_proposal")?["계획"]:[]),"행동 선택","도구 실행","결과 전달",...(kinds.has("embedding_call")?["기억 조회"]:[])];
}
export type AtlasReason={official:string[];agent:string[];source:string;status:"returned"|"not_returned"|"not_recorded"|"count_only";tokens:number|null};
export function reasoningFor(run:Run,event:TraceEvent|undefined):AtlasReason{
  if(!event)return {official:[],agent:[],source:"",status:"not_recorded",tokens:null};
  // Mirrors may contain a count while the observer has the actual summary body.
  // Prefer the richest response already observed, never a future mirror.
  const responses=run.events.filter(e=>e.kind==="model_response"&&!!event.call&&e.call===event.call&&
    (e.id===event.id||(event.offsetMs!==null&&e.offsetMs!==null?e.offsetMs<=event.offsetMs:run.events.indexOf(e)<=run.events.indexOf(event))));
  const score=(e:TraceEvent)=>(e.reasoningSummary?.fragments?.length?100:0)+(e.reasoningSummary?.publicExcerpts?.length?40:0)+(e.body?.parts.output?20:0)+(e.reasoningSummary?1:0);
  const available=responses.sort((a,b)=>score(b)-score(a))[0];
  const summary=available?.reasoningSummary;
  let official=summary?.fragments?.length?summary.fragments:summary?.publicExcerpts??[];
  const react=run.reactTrace?.steps.find(s=>s.callId===event.call);
  const turn=run.taskMap?.selfDebugTurns?.find(t=>t.call===event.call);
  const agent:string[]=[];
  if(available){
    if(!official.length&&react?.officialSummary?.length)official=react.officialSummary;
    if(!official.length&&turn?.summary?.length)official=turn.summary;
    if(react?.thought)agent.push(react.thought);
    else if(turn?.thought)agent.push(turn.thought);
    const body=available.body?.parts.output?.text;
    if(body)try{
      const value=JSON.parse(body);
      if(!official.length&&Array.isArray(value.output))official=value.output.filter((i:{type?:string})=>i.type==="reasoning")
        .flatMap((i:{summary?:{text?:string}[]})=>(i.summary??[]).flatMap(x=>x.text?[x.text]:[]));
      // `reason` in visible assistant text is an explanation, not the private CoT.
      const texts=Array.isArray(value.output)?value.output.filter((i:{type?:string})=>i.type==="message").flatMap((i:{content?:{text?:string}[]})=>(i.content??[]).flatMap(x=>x.text?[x.text]:[])):[body];
      for(const s of texts)try{const p=JSON.parse(s);if(typeof p.reason==="string")agent.push(p.reason);}catch{/* visible plain text remains in response details */}
    }catch{/* non-JSON output has no official reasoning field */}
  }
  const count=summary?.count??available?.details.summary_fragments;
  return {official:[...new Set(official)],agent:[...new Set(agent)],source:available?`${available.source} · L${available.line}`:"",
    status:official.length?"returned":typeof count==="number"&&count>0?"count_only":count===0?"not_returned":"not_recorded",
    tokens:positive(available?.details.reasoning_tokens)?Number(available!.details.reasoning_tokens):null};
}
export type AtlasCell={event:TraceEvent;start:TraceEvent;done:boolean;code:string;stdout:string|null;stderr:string|null;output:string|null;command:string;source:string;partial:boolean;exitCode:number|null;room?:DockEvent["room"]};
export function cellFor(run:Run,frames:AtlasFrame[],cursor:number):AtlasCell|null{
  const seen=frames.slice(0,cursor+1);
  const current=[...seen].reverse().find(f=>f.event.kind==="python_execution"||f.event.kind==="python_start"||f.dock?.span.op==="execute_python"||f.event.details.tool_name==="execute_python");
  if(!current)return null;
  const e=current.event,dock=current.dock;
  const done=dock?dock.done:(e.kind==="python_execution"||e.recordedKind==="span_end"||e.kind==="span_end")&&e.recordedKind!=="span_start";
  const end=dock?run.events.find(x=>x.id===dock.span.end):e;
  const start=dock?run.events.find(x=>x.id===dock.span.start):run.events.find(x=>e.links.includes(x.id)&&(x.kind==="python_start"||x.recordedKind==="span_start"||x.kind==="span_start"));
  const pair=start??e;
  const body=e.body?.parts??{},startBody=pair.body?.parts??{};
  // A call may execute several cells. Only an exact execution match is safe.
  const candidates=run.events.filter(x=>x.call===e.call&&x.kind==="python_execution");
  const turn=candidates.length===1?run.taskMap?.selfDebugTurns?.find(t=>t.call===e.call):undefined;
  const exact=run.reactTrace?.steps.flatMap(s=>s.executions).find(x=>x.id===e.id||x.id===pair.id);
  const correlated=run.reactTrace?.steps.filter(s=>s.callId===e.call).flatMap(s=>s.executions)
    .filter(x=>x.stage===e.stage&&x.operation===e.details.operation)??[];
  const react=exact??(correlated.length===1?correlated[0]:undefined);
  const code=body.code?.text??startBody.code?.text??react?.code??turn?.code??dock?.span.code.join("\n")??"";
  const stdout=done?(body.stdout?.text??react?.stdout??turn?.stdout??(dock?.span.stdoutChars===0?"":null)):null;
  const stderr=done?(body.stderr?.text??react?.stderr??turn?.stderr??(dock?.span.stderrChars===0?"":null)):null;
  const output=done?(body.output?.text??react?.result??dock?.span.preview?.join("\n")??(dock?.span.error?"도구 오류: "+dock.span.error:null)):null;
  return {event:done?end??e:e,start:pair,done,code,stdout,stderr,output,
    command:turn?.command??(dock?.span.path?"python "+dock.span.path+(dock.span.args?.length?" "+dock.span.args.join(" "):""):"Python 코드 셀"),
    source:`${e.source} · L${e.line}`,partial:body.code?.omittedAt!=null||(!body.code&&!startBody.code&&!react?.code&&!turn?.code&&!!dock?.span.code.length),
    exitCode:positive(e.details.exit_code)?Number(e.details.exit_code):typeof e.details.exit_code==="number"?e.details.exit_code:turn?.exitCode??dock?.span.exitCode??null,room:dock?.room};
}
export function frameTime(frame:AtlasFrame|undefined){return frame?.at==null?"시각 미기록":"+"+elapsed(frame.at);}
