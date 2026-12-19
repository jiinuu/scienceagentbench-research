import type {ReactNode} from "react";
import {ArrowRight,FileText,Terminal} from "lucide-react";
import type {Run} from "./trace-dashboard-data";
import {frameTime,type AtlasFrame} from "./task-map-atlas-data";
import {eventAtCursor,eventChannels,playbackActivity} from "./task-map-atlas-activity";

const mask=(text:string)=>text.replace(/\b(?:sk-(?:proj-)?[\w-]{20,}|gh[pousr]_[\w]{20,})\b/g,"[인증정보 가림]").replace(/(Bearer\s+)[\w.\-]{20,}/g,"$1[가림]");
function Part({title,part}:{title:string;part?:{text:string;omittedAt:"start"|"end"|null}}){return <section className="atlas-event-channel"><h3>{title}{part?.omittedAt?" · 보존된 발췌":""}</h3>{part?<pre>{part.text.length?mask(part.text):"출력 없음 · 0자"}</pre>:<p className="atlas-zoom-empty">이 시점의 본문 미수집</p>}</section>;}

export function EventZoom({run,frames,cursor,id,requestView,openEvent}:{run:Run;frames:AtlasFrame[];cursor:number;id:string;requestView?:(frame:AtlasFrame)=>ReactNode;openEvent:(id:string)=>void}){
  const frame=eventAtCursor(frames,cursor,id);
  if(!frame)return <div className="atlas-zoom-readable"><p>이 기록은 현재 재생 시점에 아직 도착하지 않았습니다.</p></div>;
  const index=frames.findIndex(f=>f.event.id===id),seen=frames.slice(0,index+1).map(f=>f.event),activity=playbackActivity(run,frames,index),parts=eventChannels(frame,seen,run),event=frame.event;
  const requestKinds=new Set(["request_input","instruction_delivery","request_composition","attachment","model_response","model_error"]);
  const priorRequests=requestKinds.has(event.kind)?frames.slice(0,index+1).filter(f=>f.event.kind==="request_input"&&!!event.call&&f.event.call===event.call):[];
  const request=event.kind==="request_input"?frame:priorRequests.find(f=>f.event.id===event.details.request_event||event.links.includes(f.event.id))??(priorRequests.length===1?priorRequests[0]:undefined);
  const command=frame.dock?{operation:frame.dock.span.op,path:frame.dock.span.path??null,args:frame.dock.span.args??[],container:frame.dock.room.container}:null;
  const originIds=[...new Set([...activity.origins,...event.links.filter(link=>seen.some(e=>e.id===link))])];
  return <div className="atlas-zoom-readable atlas-event-record" data-event-record={event.id} data-event-time={frame.at??"unknown"}>
    <header className="atlas-event-flow"><span>{activity.actor}</span><ArrowRight size={17}/><span>{activity.target||activity.actor}</span><b>{activity.verb}</b></header>
    <p className="atlas-event-source">{frameTime(frame)} · {event.source} · L{event.line} · {event.body?.origin==="reconstructed"?"재구성 본문":event.body?.origin==="observed"?"관측 본문":"저장 기록"}</p>
    {!!activity.files.length&&<div className="atlas-event-files">{activity.files.map((file,i)=><span key={file.path+i}><FileText size={13}/><code>{file.path}</code><small>{file.label}</small></span>)}</div>}
    {command&&<section className="atlas-event-args"><h3><Terminal size={15}/>실행 인자 · 기록값</h3><dl>{Object.entries(command).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{Array.isArray(value)?value.join(" "):value??"미기록"}</dd></div>)}</dl></section>}
    {request&&requestView?<section className="atlas-event-request">{requestView(request)}</section>:<>{(!command||parts.input)&&<Part title="입력" part={parts.input}/ >}{parts.system&&<Part title="기본 지시" part={parts.system}/ >}{parts.instructions&&<Part title="지시문" part={parts.instructions}/ >}</>}
    {parts.code&&<Part title="실제로 전달·실행한 코드" part={parts.code}/ >}
    <div className="atlas-event-output-grid"><Part title="stdout" part={parts.stdout}/><Part title="stderr" part={parts.stderr}/></div><Part title={event.kind==="attachment"?"다음 요청에 포함한 결과":"반환·응답 본문"} part={parts.output}/>
    {event.status==="fail"&&<section className="atlas-event-failure"><h3>오류 기록</h3><pre>{mask(JSON.stringify(event.details,null,2))}</pre>{frame.dock?.done&&frame.dock.span.error&&<pre>{mask(frame.dock.span.error)}</pre>}</section>}
    {!!originIds.length&&<section className="atlas-event-links"><h3>이 기록과 연결된 이전 사건</h3>{originIds.map(link=>{const source=frames.find(f=>f.event.id===link);return <button key={link} onClick={()=>openEvent(link)}>{source?.label??link}<small>{frameTime(source)}</small><ArrowRight size={13}/></button>;})}</section>}
    <details className="atlas-event-raw"><summary>이 시점의 원본 기록</summary><pre>{mask(JSON.stringify(event,null,2))}</pre></details>
  </div>;
}
