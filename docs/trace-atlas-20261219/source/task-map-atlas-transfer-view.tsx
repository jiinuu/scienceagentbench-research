import {ArrowRight} from "lucide-react";
import type {Run} from "./trace-dashboard-data";
import {frameTime,type AtlasFrame} from "./task-map-atlas-data";
import {eventChannels} from "./task-map-atlas-activity";
import {callIO} from "./task-map-atlas-io";
import {IOBlocks} from "./task-map-atlas-io-view";
import {codeJourney,feedbackAtRequest,transferFrame,type TransferSelection} from "./task-map-atlas-transfer";
const safe=(s:string)=>s.replace(/\b(?:sk-(?:proj-)?[\w-]{20,}|gh[pousr]_[\w]{20,})\b/g,"[인증정보 가림]").replace(/(Bearer\s+)[\w.\-]{20,}/g,"$1[가림]");
const names:Record<string,string>={model:"Model",runner:"Runner",work:"작업 Docker",task:"태스크",grade:"평가기",replay:"Replay",submission:"제출물",logs:"수집기",memory:"기억"};
function Body({title,part}:{title:string;part?:{text:string;omittedAt:"start"|"end"|null}}){return <section className="atlas-transfer-body"><h3>{title}{part?.omittedAt?" · 발췌":""}</h3>{part?<pre>{part.text?safe(part.text):"출력 없음 · 0자"}</pre>:<p className="atlas-zoom-empty">본문 미수집</p>}</section>;}
export function Journey({run,frames,cursor,open}:{run:Run;frames:AtlasFrame[];cursor:number;open:(selection:TransferSelection)=>void}){
 const journey=codeJourney(run,frames,cursor);
 return <div className="atlas-code-journey" aria-label="코드와 실행 결과의 전달 흐름"><span>코드 흐름</span>{journey.steps.map((step,i)=><div key={i}><button disabled={!step.event} data-journey-event={step.event} title={step.basis} onClick={()=>open({source:step.source,target:step.target,label:step.label,event:step.event})}>{step.label}<small>{step.event?"기록":"대기·미확인"}</small></button>{i<journey.steps.length-1&&<ArrowRight size={12}/>}</div>)}<small title="생성 코드와 실제 전달 코드의 보존 본문 비교">{journey.codeMatch==="exact"?"코드 원문 일치":journey.codeMatch==="different"?"코드 변경 있음":"코드 원문 비교 미확인"}</small></div>;
}
export function TransferView({run,frames,cursor,selection,openEvent}:{run:Run;frames:AtlasFrame[];cursor:number;selection:TransferSelection;openEvent:(id:string)=>void}){
 const available=frames.slice(0,cursor+1),frame=selection.event?available.find(f=>f.event.id===selection.event):selection.internal?undefined:transferFrame(frames,cursor,selection.source,selection.target);
 if(!frame)return <div className="atlas-zoom-readable atlas-transfer-view"><h3>{selection.label}</h3><p>구조에 표시된 연결입니다. 현재 재생 시점까지 이 화살표의 전달 사건이 확인되지 않았습니다.</p><p>연결선의 존재만으로 입출력 전달이나 실행을 완료한 것으로 표시하지 않습니다.</p></div>;
 const at=frames.indexOf(frame),io=callIO(run,frames,at),parts=eventChannels(frame,frames.slice(0,at+1).map(f=>f.event),run),request=frame.event.kind==="request_input",response=frame.event.kind==="model_response";
 const links=request?feedbackAtRequest(run,available,frame.event):[];
 return <div className="atlas-zoom-readable atlas-transfer-view" data-transfer-event={frame.event.id}>
  <header className="atlas-event-flow"><span>{names[selection.source]??selection.source}</span><ArrowRight size={17}/><span>{names[selection.target]??selection.target}</span><b>{selection.label}</b></header>
  <p className="atlas-event-source">{frameTime(frame)} · {frame.event.source} · L{frame.event.line}</p>
  {request?<><h3>{frame.event.body?.origin==="reconstructed"&&!frame.event.wireRequests?.length?"보존 자료로 재구성한 요청 입력":"Runner가 실제 요청에 넣은 입력"}</h3><IOBlocks side={io.input}/>{links.length>0&&<section className="atlas-transfer-feedback"><h3>이 요청에 연결된 실행 결과 · {links.length}건</h3>{links.map(({link,origin,attachment})=>{const p=eventChannels(origin,available.map(f=>f.event),run);return <article key={attachment.event.id+origin.event.id}><p>{frameTime(origin)} · 실행 결과 <ArrowRight size={12}/> {frameTime(attachment)} · 요청 연결 기록</p><div className="atlas-transfer-pair"><div><Body title="실행 결과 · stdout" part={p.stdout}/><Body title="실행 오류 · stderr" part={p.stderr}/><Body title="결과 본문" part={p.output}/></div><div><p>원본 결과 ID → 첨부 ID → 요청 ID</p><code>{link.origin}<br/>{link.attachment}<br/>{frame.event.id}</code><p>{link.status}</p><button onClick={()=>openEvent(origin.event.id)}>원본 실행 결과</button><button onClick={()=>openEvent(attachment.event.id)}>실제로 연결된 피드백</button></div></div></article>;})}</section>}</>:response?<><h3>Model이 생성하고 Runner가 수신한 내용</h3><IOBlocks side={io.output} output/></>:<><Body title="실제로 전달·실행한 코드" part={parts.code}/>{frame.dock&&<dl className="atlas-facts"><dt>작업</dt><dd>{frame.dock.span.op}</dd><dt>파일·인자</dt><dd>{frame.dock.span.path} {frame.dock.span.args?.join(" ")}</dd><dt>컨테이너</dt><dd>{frame.dock.room.container}</dd></dl>}<div className="atlas-transfer-pair"><Body title="stdout" part={parts.stdout}/><Body title="stderr" part={parts.stderr}/></div><Body title="반환 결과" part={parts.output}/></>}
  <button className="atlas-transfer-original" onClick={()=>openEvent(frame.event.id)}>이 사건의 전체 입출력·원본 필드 <ArrowRight size={13}/></button>
 </div>;
}
