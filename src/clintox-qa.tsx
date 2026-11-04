import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Download, Pause, Play, Upload, Square, ChevronRight } from 'lucide-react';
import { harnessNames, ids, metric, phaseFor, phaseNames, readReport, type HarnessId, type QAEvent, type QAReport } from './clintox-qa-data';
import './clintox-qa.css';

const base = '#harness/live';
const localURL = 'http://127.0.0.1:4180/research.html' + base;
const isRunner = ['127.0.0.1', 'localhost'].includes(window.location.hostname) && window.location.port === '4180';
type Status = { ready: boolean; error?: string; csrf: string; active: string | null; runs: { id: string; at: number; status: string }[] };
const json = (value: unknown) => JSON.stringify(value, null, 2);
const display = (value: unknown) => typeof value === 'string' ? value : json(value);
function selectedHref(id: HarnessId, event?: QAEvent) { return `${base}/${id}${event ? '/' + event.cursor : ''}`; }

async function api(path: string, options?: RequestInit) {
  const response = await fetch('/api/clintox/' + path, { ...options, cache: 'no-store' });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || '실행기 응답을 확인할 수 없습니다.');
  return data;
}

function Conditions({report}: { report: QAReport | null }) {
  const manifest = report?.events.find(e => e.kind === 'manifest')?.output;
  return <details className="qa-conditions"><summary>동일 조건과 하네스 차이</summary>
    <dl>
      <div><dt>공통</dt><dd>gpt-6-luna · reasoning low · 각 1회 · 동일한 학습/검증/테스트 입력 · 시드 42 지시</dd></div>
      <div><dt>상한</dt><dd>모델 호출 최대 11회, 응답당 8,192 / 누적 출력 32,768토큰. 입력 누적 120,000토큰은 UTF-8 바이트 상한으로 사전 검사합니다. 코드 실행당 900초 · 2 CPU · 3 GiB.</dd></div>
      <div><dt>Direct</dt><dd>코드 생성 1회. 첫 실행은 최종 제출 이후입니다.</dd></div>
      <div><dt>Self-Debug</dt><dd>최초 생성 + 최대 10회 수정. 실행 성공·파일 존재, 같은 코드 반복, 예산 소진 시 종료합니다. 시험 실행은 점수를 매기지 않습니다.</dd></div>
      <div><dt>OpenHands</dt><dd>0.10.0의 실제 CodeActAgent 1.9를 사용합니다. Bash·IPython 결과를 보고 다음 행동을 고릅니다. Luna 전송·컨테이너 실행을 연결한 연구용 어댑터이며 브라우저와 agentskills 보조 도구는 제외했습니다.</dd></div>
      <div><dt>별도 채점</dt><dd>최종 solution.py를 새 컨테이너에서 실행합니다. 테스트 정답은 호스트 채점기에만 있으며 점수는 에이전트에 반환하지 않습니다. 주 지표는 두 라벨의 양성 F1 평균(임계값 0.5), ROC-AUC는 보조 지표입니다.</dd></div>
    </dl>
    <p>로컬 ClinTox 분할을 쓰는 탐색 실험입니다. 논문 원 실험의 재현이나 1회 결과에 따른 우열 확정을 뜻하지 않습니다.</p>
    <div className="qa-links"><a href="https://github.com/OSU-NLP-Group/ScienceAgentBench/blob/main/agent.py" target="_blank" rel="noreferrer">Direct / Self-Debug 원문</a><a href="https://github.com/OpenHands/OpenHands/blob/642e01b67395810d418421a51943b9eca6a38899/openhands/agenthub/codeact_agent/codeact_agent.py" target="_blank" rel="noreferrer">고정된 OpenHands 구현</a><a href="https://developers.openai.com/api/docs/models/gpt-6-luna" target="_blank" rel="noreferrer">Luna 명세</a></div>
    {manifest && <details><summary>실제 입력·환경·해시 manifest</summary><pre>{json(manifest)}</pre></details>}
  </details>;
}

function EventDetail({event, events, harness}: {event: QAEvent; events: QAEvent[]; harness: HarnessId}) {
  const peer = events.find(e => e.spanId === event.spanId && e.eventId !== event.eventId);
  const cause = events.find(e => e.eventId === event.causeEventId || e.spanId === event.causeEventId);
  const output = event.output;
  const score = metric(event);
  return <article className="qa-event" key={event.eventId}>
    <p className="qa-event-meta">행동 {event.cursor} · {new Date(event.at*1000).toLocaleTimeString('ko-KR')} {event.duration_ms != null ? `· ${(event.duration_ms/1000).toFixed(1)}초` : ''}</p>
    <h2>{event.title}</h2>
    {event.ok === false && <p className="qa-error-label">실패 신호가 기록됐습니다.</p>}
    {event.input?.command != null && <pre className="qa-command">{String(event.input.command)}</pre>}
    {event.kind === 'model_request' && <p>직전까지의 과제·관찰을 Luna에 전달했습니다. 아래에서 정확한 요청 본문을 확인할 수 있습니다.</p>}
    {event.kind === 'model_response' && <p>모델의 공개 응답을 받았습니다. 내부 사고 과정을 추정해 채우지 않습니다.</p>}
    {event.kind === 'tool_result' && <>
      <p>종료 코드 <strong>{String(output?.exit_code)}</strong>{output?.timed_out ? ' · 시간 초과' : ''}{event.phase === 'evaluation' ? ' · 수정 루프로 돌아가지 않습니다.' : ' · 다음 모델 입력의 근거입니다.'}</p>
      {!!output?.stderr && <><pre className="qa-error-excerpt">{String(output.stderr).trim().split('\n').filter(Boolean).at(-1)?.slice(-300)}</pre><details><summary>오류 원문 전체 · stderr</summary><pre>{String(output.stderr)}</pre></details></>}
      {!!output?.stdout && <details><summary>표준 출력 stdout</summary><pre>{String(output.stdout)}</pre></details>}
    </>}
    {event.kind === 'code_change' && <>
      <p><strong>{String(output?.path)}</strong>{output?.is_revision ? '의 이전 버전과 달라진 부분입니다.' : '가 생성됐습니다.'}</p>
      <details open={!!output?.is_revision}><summary>코드 변경분</summary><pre className="qa-diff">{String(output?.diff ?? '')}</pre></details>
    </>}
    {event.kind === 'score' && <>
      <div className="qa-score"><strong>{score == null ? '점수 없음' : score.toFixed(4)}</strong><span>Macro F1 · 임계값 0.5</span></div>
      <p>{score == null ? '실행·산출물·형식 검사 결과를 확인하세요. 실패를 성능 점수 0으로 바꾸지 않습니다.' : `ROC-AUC ${metric(event,'macro_roc_auc')?.toFixed(4) ?? '—'} · 테스트 정답과 별도 비교한 결과입니다.`}</p>
    </>}
    <div className="qa-links">
      {peer && <a href={selectedHref(harness, peer)}>{peer.kind.endsWith('request') || peer.kind === 'tool_call' ? '연결된 요청' : '연결된 결과'}<ChevronRight size={14}/></a>}
      {cause && cause !== peer && <a href={selectedHref(harness, cause)}>직전 근거<ChevronRight size={14}/></a>}
    </div>
    <details className="qa-raw"><summary>원자 로그 · 입력 / 출력 / 연결 ID</summary>
      <dl><div><dt>event</dt><dd>{event.eventId}</dd></div><div><dt>span</dt><dd>{event.spanId}</dd></div></dl>
      {event.input && <><h3>정확한 입력</h3><pre>{display(event.input)}</pre></>}
      {event.output && <><h3>기록된 출력</h3><pre>{display(event.output)}</pre></>}
    </details>
  </article>;
}

function Trace({report, harness, cursor}: {report: QAReport; harness: HarnessId; cursor: number}) {
  const events = report.events.filter(e => e.harness === harness);
  const selected = Math.max(0, events.findIndex(e => e.cursor === cursor));
  const current = events[selected];
  const [playing, setPlaying] = useState(false);
  const firstError = events.find(e => e.ok === false);
  const firstRevision = events.find(e => e.kind === 'code_change' && e.output?.is_revision);
  useEffect(() => {
    if(!playing) return;
    const timer = window.setTimeout(() => {
      if(selected + 1 < events.length) window.location.hash = selectedHref(harness, events[selected+1]);
      else setPlaying(false);
    }, 1300);
    return () => clearTimeout(timer);
  }, [playing, selected, events, harness]);
  return <>
    <a className="trace-link" href={base}><ArrowLeft size={16}/>세 하네스 비교</a>
    <header className="qa-heading"><div><p className="kicker">{report.mode === 'test' ? '검증용 응답 · Luna 실험 아님' : '실제 실행 기록'}</p><h1 data-chapter-heading tabIndex={-1}>{harnessNames[harness]}</h1></div>
      <span>{events.length}개 이벤트</span></header>
    <nav className="qa-harness-switch" aria-label="같은 단계에서 하네스 비교">{ids.map(id => {
      const other=report.events.filter(e=>e.harness===id);
      const same=other.find(e=>e.kind===current?.kind && e.phase===current?.phase && (current?.kind!=='code_change'||!!e.output?.is_revision===!!current.output?.is_revision))
        ?? other.find(e=>current && phaseFor(e)===phaseFor(current));
      return <a key={id} href={selectedHref(id,same)} aria-current={id===harness ? 'page' : undefined}>{harnessNames[id]}</a>;
    })}</nav>
    {!current ? <p className="qa-empty">아직 이 하네스의 행동이 기록되지 않았습니다.</p> : <>
      <ol className="qa-phase" aria-label="현재 행동의 단계">{phaseNames.map((name,index)=>{
        const first=events.find(e=>phaseFor(e)===index);
        return <li key={name} data-active={phaseFor(current)===index}><a href={first?selectedHref(harness,first):undefined} aria-current={phaseFor(current)===index?'step':undefined} aria-disabled={!first} onClick={()=>setPlaying(false)}><span>{index+1}</span>{name}</a></li>;
      })}</ol>
      <div className="qa-controls">
        <button disabled={selected===0} onClick={()=>{setPlaying(false);window.location.hash=selectedHref(harness,events[selected-1]);}} aria-label="이전 행동"><ArrowLeft size={16}/></button>
        <button onClick={()=>setPlaying(value=>!value)}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'일시정지':'로그 재생'}</button>
        <button disabled={selected===events.length-1} onClick={()=>{setPlaying(false);window.location.hash=selectedHref(harness,events[selected+1]);}} aria-label="다음 행동"><ArrowRight size={16}/></button>
        <span>{selected+1} / {events.length}</span>
        {firstError && <a href={selectedHref(harness,firstError)} onClick={()=>setPlaying(false)}>첫 오류로</a>}
        {firstRevision && <a href={selectedHref(harness,firstRevision)} onClick={()=>setPlaying(false)}>첫 수정으로</a>}
      </div>
      <div className="qa-trace-layout">
        <nav className="qa-event-list" aria-label="원자 행동 선택">{events.map((event,i)=><a key={event.eventId} href={selectedHref(harness,event)} onClick={()=>setPlaying(false)} aria-current={i===selected?'step':undefined}>
          <span>{String(i+1).padStart(2,'0')}</span><span>{event.title}</span>{event.ok===false && <strong>오류</strong>}
        </a>)}</nav>
        <EventDetail event={current} events={events} harness={harness}/>
      </div>
    </>}
  </>;
}

export function ClinToxQA({detail}: {detail: string}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [report, setReport] = useState<QAReport | null>(null);
  const [runId, setRunId] = useState<string | null>(null);
  const [imported, setImported] = useState(false);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [harness, cursorText] = detail.split('/');
  const selectedHarness = ids.includes(harness as HarnessId) ? harness as HarnessId : null;

  useEffect(() => {
    if(!isRunner) return;
    let disposed = false;
    const poll = async () => {
      try {
        const state: Status = await api('status');
        if(disposed) return;
        setStatus(state);
        setRunId(id => id || state.active || state.runs[0]?.id || null);
      } catch { if(!disposed) setError('로컬 실행기 연결이 끊겼습니다. 다시 연결되면 기록을 복구합니다.'); }
    };
    void poll(); const timer = setInterval(poll, 3000);
    return () => { disposed = true; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if(!isRunner || !runId || imported) return;
    let disposed=false;
    let last=0;
    let accumulated: QAEvent[]=[];
    const poll=async()=>{
      try {
        const next = readReport(await api(`runs/${runId}/events?after=${last}`));
        if(disposed) return;
        const known=new Set(accumulated.map(e=>e.eventId));
        accumulated=[...accumulated,...next.events.filter(e=>!known.has(e.eventId))];
        last=next.cursor;
        setReport({...next,events:accumulated});
        setError('');
      } catch { if(!disposed) setError('이벤트를 가져오지 못했습니다. 저장된 로그로 다시 연결을 시도합니다.'); }
    };
    void poll();const timer=setInterval(poll,1800);
    return()=>{disposed=true;clearInterval(timer);};
  },[runId,imported]);

  async function start(event: FormEvent) {
    event.preventDefault(); if(!status || busy) return;
    setBusy(true);setError('');
    const credential=key;setKey('');
    try {
      const result=await api('start',{method:'POST',headers:{'content-type':'application/json','x-qa-token':status.csrf},body:JSON.stringify({key:credential})});
      setImported(false);setReport(null);setRunId(result.id);setStatus({...status,active:result.id});window.location.hash=base;
    } catch(e) { setError(e instanceof Error ? e.message : '실행 시작 실패'); }
    finally { setBusy(false); }
  }
  async function cancel() {
    if(!status) return;
    try {await api('cancel',{method:'POST',headers:{'content-type':'application/json','x-qa-token':status.csrf},body:'{}'});}
    catch {setError('중단 요청을 전달하지 못했습니다.');}
  }
  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file=event.target.files?.[0]; if(!file) return;
    try {
      if(file.size>32_000_000) throw new Error('결과 파일은 32 MB 이하만 열 수 있습니다.');
      const importedReport=readReport(JSON.parse(await file.text()));
      setImported(true);setReport({...importedReport,running:false});setError('');window.location.hash=base;
    } catch(e) {setError(e instanceof Error?e.message:'결과를 읽지 못했습니다.');}
    event.target.value='';
  }
  function download() {
    if(!report) return;
    const url=URL.createObjectURL(new Blob([json(report)],{type:'application/json'}));
    const link=document.createElement('a');link.href=url;link.download=`clintox-${report.id}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const running = !imported && !!status?.active;
  return <section className="qa-page">
    {selectedHarness && report ? <Trace report={report} harness={selectedHarness} cursor={Number(cursorText)}/> : <>
      <header className="qa-heading"><div><p className="kicker">CLINTOX · LUNA · 3 HARNESSES</p><h1 data-chapter-heading tabIndex={-1}>실제 실행 비교</h1><p>한 번씩 실행하고, 첫 오류에서 코드 수정까지 따라갑니다.</p></div></header>
      {report?.mode==='test' && <p className="qa-notice">검증용 응답을 넣은 시스템 테스트입니다. 실제 Luna 성능 결과가 아닙니다.</p>}
      {imported && <p className="qa-notice">불러온 결과 · 파일에 기록된 이벤트입니다. 이 페이지가 출처를 인증하지는 않습니다.</p>}
      {!isRunner ? <div className="qa-launch"><div><strong>실험은 이 컴퓨터의 실행기에서</strong><p>키 입력과 실행은 로컬에서, 결과 JSON 비교는 이 페이지에서 할 수 있습니다.</p></div><a className="qa-primary" href={localURL}>로컬 실험 열기 <ArrowRight size={16}/></a></div> :
        running ? <div className="qa-launch"><div role="status"><strong>실행 중 · 이벤트를 자동 저장합니다</strong><p>탭을 새로 열어도 진행 중인 실행과 저장된 로그를 복구합니다.</p></div><button onClick={cancel}><Square size={14}/>실행 중단</button></div> :
        <form className="qa-launch qa-form" onSubmit={start}><label>이번 실행에 사용할 OpenAI API 키<input type="password" value={key} onChange={event=>setKey(event.target.value)} autoComplete="off" spellCheck={false} placeholder="sk-…" required minLength={20}/><small>브라우저 저장소·로그에 저장하지 않습니다. API 사용료가 발생합니다.</small></label><button type="submit" className="qa-primary" disabled={!status?.ready || busy || !key}>{busy?'시작 중…':'세 하네스 각 1회 실행'}<ArrowRight size={16}/></button>{!status?.ready && <p role="status">{status?.error || '실행 환경 확인 중…'}</p>}</form>}
      <div className="qa-overview" aria-label="하네스별 실행 결과">
        <div className="qa-table-head"><span>하네스 / 흐름</span><span>진행</span><span>호출 · 수정</span><span>F1</span></div>
        {ids.map(id=>{
          const events=report?.events.filter(e=>e.harness===id)??[];
          const score=events.filter(e=>e.kind==='score').at(-1);
          const calls=events.filter(e=>e.kind==='model_request').length;
          const revisions=events.filter(e=>e.kind==='code_change'&&e.output?.is_revision).length;
          const value=metric(score);
          const last=events.at(-1);
          const label=score ? value==null ? '채점 실패' : '채점 완료' : events.some(e=>e.kind==='harness_error'||e.kind==='stopped') ? '중단' : last?.kind==='done' ? '채점 미완료' : last ? last.title : '미실행';
          return <a className="qa-row" href={report?selectedHref(id):undefined} aria-disabled={!report} key={id}>
            <div><strong>{harnessNames[id]}</strong><small>{id==='direct'?'생성 → 제출 → 첫 실행·채점':id==='debug'?'생성 → 시험·수정 ↺ → 제출·채점':'관찰 → 도구·수정 ↺ → 제출·채점'}</small></div>
            <span className="qa-state" data-running={running&&last&&last.kind!=='done'}>{label}</span><span>{calls}회 · {revisions}회</span><strong>{value==null?'—':value.toFixed(4)}<ChevronRight size={14}/></strong>
          </a>;
        })}
      </div>
      <div className="qa-toolbar">
        <input type="file" accept="application/json,.json" ref={input} hidden onChange={importFile}/>
        <button onClick={()=>input.current?.click()}><Upload size={15}/>결과 JSON 열기</button>
        {report && <button onClick={download}><Download size={15}/>결과 저장</button>}
        {status && status.runs.length>0 && <label>저장된 실행<select value={imported?'':runId??''} onChange={e=>{setImported(false);setReport(null);setRunId(e.target.value);}}><option value="" disabled>선택</option>{status.runs.map(run=><option key={run.id} value={run.id}>{new Date(run.at*1000).toLocaleString('ko-KR')} · {run.status}</option>)}</select></label>}
      </div>
      {error && <p className="qa-error-label" role="alert">{error}</p>}
      <Conditions report={report}/>
      {!isRunner && <details className="qa-conditions"><summary>로컬 실행기가 열리지 않나요?</summary><p>에이전트 실험 폴더에서 아래 명령을 실행한 뒤 로컬 실험을 여세요.</p><pre>powershell -ExecutionPolicy Bypass -File tools/start_clintox_qa.ps1</pre></details>}
      <p className="qa-footnote">세탁기 QA 스튜디오의 MindScope 기록 방식을 적용했습니다. 요청·결과는 같은 span으로, 수정은 직전 행동과 연결됩니다. 여기서 행동은 관측된 API 요청·도구 호출·파일 변경 단위입니다.</p>
    </>}
  </section>;
}
