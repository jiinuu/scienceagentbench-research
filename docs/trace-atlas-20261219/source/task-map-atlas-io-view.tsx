import {ArrowRight,Code2,FileText,GitBranch,Maximize2} from "lucide-react";
import type {CallIO,IOBlock,IOSide} from "./task-map-atlas-io";

const safe=(s:string)=>s.replace(/\b(?:sk-(?:proj-)?[\w-]{20,}|gh[pousr]_[\w]{20,})\b/g,"[인증정보 가림]").replace(/(Bearer\s+)[\w.\-]{20,}/g,"$1[가림]");
const kinds={instruction:"지시",message:"메시지",history:"이전 대화",feedback:"실행 결과",tools:"도구 정의",code:"코드",file:"파일",action:"도구·행동",reason:"공개 설명"};
const count=(side:IOSide)=>Object.entries(kinds).flatMap(([kind,name])=>{const n=side.blocks.filter(b=>b.kind===kind).length;return n?[`${name} ${n}`]:[];}).join(" · ");
const preview=(side:IOSide,output:boolean)=>output?side.blocks.find(b=>b.kind==="code"||b.kind==="file")??side.blocks.find(b=>b.kind==="action")??side.blocks[0]:side.blocks.filter(b=>b.kind==="feedback").at(-1)??side.blocks.filter(b=>b.kind==="message").at(-1)??side.blocks[0];
function empty(side:IOSide,output:boolean){return side.state==="waiting"?output?"이 호출의 응답 수신 전":"입력 구성 기록을 기다립니다.":side.state==="prepared"?"준비된 입력 · 전송 기록은 아직 없습니다.":output?"응답 이벤트는 있으나 본문이 보존되지 않았습니다.":"요청 이벤트는 있으나 입력 본문이 보존되지 않았습니다.";}
export function IOBar({io,open}:{io:CallIO;open:(side:"input"|"output")=>void}){
 return <section className="atlas-io-first" aria-label="Runner 입력과 Model 출력"><header><strong>입출력</strong><span>{io.ordinal?`호출 ${io.ordinal}`:"첫 입력 준비"}</span><small>같은 호출의 입력과 생성 결과</small></header>
   <div className="atlas-io-pair">{(["input","output"] as const).map(which=>{const output=which==="output",side=io[which],block=preview(side,output);return <button key={which} className={"atlas-io-preview "+which} onClick={()=>open(which)} data-io-side={which} data-io-event={side.event?.id} aria-label={output?"Model이 생성한 출력 전체 보기":"Runner가 구성한 입력 전체 보기"}>
     <div className="atlas-io-preview-heading">{output?<Code2 size={14}/>:<FileText size={14}/>}<strong>{output?"Model 출력":"Runner 구성 입력"}</strong><span>{side.state==="recorded"?side.partial?"발췌 기록":"본문 기록":side.state==="waiting"?"대기":side.state==="prepared"?"준비":"본문 미수집"}</span><Maximize2 size={12}/></div>
     <p className="atlas-io-count">{count(side)||(!output&&io.fields.length?"구성 필드 · "+io.fields.join(" · "):output?"생성 코드 · 파일 · 도구 호출":"지시 · 대화 이력 · 실행 결과")}</p>
     {block?<pre className={block.kind==="code"||block.kind==="file"?"is-code":""}>{safe(block.text.slice(0,900))}{block.text.length>900?"\n… 전체 보기":""}</pre>:<p className="atlas-io-no-body">{empty(side,output)}</p>}
   </button>;})}<span className="atlas-io-transfer" aria-hidden="true"><ArrowRight size={16}/></span></div>
 </section>;
}
export function IOBlocks({side,output=false}:{side:IOSide;output?:boolean}){
 return <div className="atlas-io-blocks">{side.partial&&<p className="atlas-zoom-note">원문 일부만 보존된 기록입니다.</p>}{side.blocks.map(block=><section key={block.id} className="atlas-io-block" data-block-kind={block.kind}><h3>{block.label}</h3><pre className={block.kind==="code"||block.kind==="file"?"atlas-generated-code":""}>{safe(block.text)}</pre></section>)}{!side.blocks.length&&<p className="atlas-zoom-empty">{empty(side,output)}</p>}
   {side.raw!==undefined&&<details className="atlas-io-raw"><summary>보존된 원본 {output?"응답":"입력"} 본문</summary><pre>{safe(side.raw)}</pre></details>}
 </div>;
}
export function IOZoom({io,focus,openEvent}:{io:CallIO;focus?:"input"|"output";openEvent:(id:string)=>void}){
 return <div className="atlas-io-full" data-focus-side={focus}>{(["input","output"] as const).map(which=>{const side=io[which];return <section key={which}><header><h3>{which==="input"?"Runner가 구성한 입력":"Model이 생성한 출력"}</h3><p>{count(side)}</p>{side.event&&<button onClick={()=>openEvent(side.event!.id)}>해당 시점 입출력·원본 위치 <ArrowRight size={12}/></button>}</header><IOBlocks side={side} output={which==="output"}/>{which==="input"&&io.fields.length>0&&<p className="atlas-zoom-note">입력 구성 필드: {io.fields.join(" · ")}</p>}<p className="atlas-zoom-source">{side.source}</p></section>;})}</div>;
}
export function HarnessDiagram({name,flow,open}:{name:string;flow:{steps:{label:string;event?:string}[];current:number;declared:boolean};open:(event?:string)=>void}){
 return <div className="atlas-harness-structure" aria-label="에이전트 하네스 구조"><div className="atlas-harness-label"><GitBranch size={11}/><b>Agent harness · {name}</b><span>{flow.declared?"등록 구조":"로그 기반 흐름"}</span></div>
   <ol className="atlas-harness-flow">{flow.steps.map((step,i)=><li key={step.label+":"+i}><button aria-current={i===flow.current?"step":undefined} data-phase-event={step.event} className={i===flow.current?"active":step.event?"observed":""} onClick={()=>open(step.event)} title={step.event?"이 단계의 실제 입출력":"하네스 전체 보기"}>{step.label}</button>{i<flow.steps.length-1&&<ArrowRight size={10} aria-hidden="true"/>}</li>)}</ol>
 </div>;
}
