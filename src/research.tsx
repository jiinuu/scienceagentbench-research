import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, FlaskConical, Layers3 } from "lucide-react";
import { candidates, categories, domains, lunaDocs, original, paper, phases, plans, repo, questions } from "./research-data";
import "./research.css";
import { HarnessComparisonFlow } from "./harness-pipeline";
import { HypothesisLab } from "./research-hypothesis";
import { TodayExperiment } from "./research-today";
import { FollowupMap } from "./research-followup-map";
import { AbstractReading, DisciplineMap, LineageMap } from "./research-lineage-view";

import { readScene, sceneHref, scenes, type Scene } from "./research-scenes";

const notesKey = "science-agent-research:notes:v1";
const sourceSection = (section: string) => paper + "#" + section;

function Source({href, children}: {href:string; children:ReactNode}) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={14} aria-hidden="true" /></a>;
}

type ComparisonRow = { id: string; heading: ReactNode; cells: ReactNode[] };

function ComparisonTable({caption, columns, rows, mobileRow}: {
  caption: string;
  columns: string[];
  rows: ComparisonRow[];
  mobileRow?: string;
}) {
  return <table className="comparison" role="table" aria-label={caption} data-mobile-filter={mobileRow ? true : undefined}>
    <thead role="rowgroup"><tr role="row">{columns.map(column =>
      <th key={column} role="columnheader" scope="col">{column}</th>
    )}</tr></thead>
    <tbody role="rowgroup">{rows.map(({id, heading, cells}) =>
      <tr key={id} role="row" data-mobile-active={mobileRow === id ? true : undefined}>
        <th role="rowheader" scope="row">{heading}</th>
        {cells.map((cell, index) => <td key={columns[index+1]} role="cell">
          <span className="mobile-label" aria-hidden="true">{columns[index+1]}</span>{cell}
        </td>)}
      </tr>
    )}</tbody>
  </table>;
}
const davisStages = [
  {
    title: "데이터 처리",
    withoutKnowledge: "로컬 약물 목록, 단백질 서열, 결합 친화도 행렬을 읽었습니다.",
    withKnowledge: "DeepPurpose 자동 로더가 벤치마크용으로 수정된 로컬 데이터를 읽지 못했습니다.",
  },
  {
    title: "모델 입력",
    withoutKnowledge: "SMILES의 일부 원소 기호를 세고, 단백질 서열은 앞 100개 아미노산을 숫자로 바꿨습니다.",
    withKnowledge: "약물의 원자·결합 그래프는 MPNN, 단백질의 아미노산 서열은 1차원 CNN에 넣도록 설계했습니다.",
  },
  {
    title: "학습",
    withoutKnowledge: "두 입력을 합친 벡터로 랜덤 포레스트를 학습했습니다. 트리 50개와 최대 깊이 10을 설정했습니다.",
    withKnowledge: "두 인코더를 결합해 친화도를 예측하는 구조와 5회 학습을 설정했습니다. 로딩 실패로 학습은 시작되지 않았습니다.",
  },
  {
    title: "평가",
    withoutKnowledge: "코로나19 표적에 대한 예측 친화도로 후보를 정렬했지만, 기준 상위 5개 약물을 맞히지 못했습니다.",
    withKnowledge: "실행이 중단돼 후보 순위를 평가할 수 없었습니다.",
  },
];

function FailureEvidence() {
  return <div className="panel failure-evidence">
    <article aria-labelledby="davis-title">
      <p className="kicker">논문에서 확인 · 부록 E.2</p>
      <h3 id="davis-title">DAVIS 약물–표적 예측</h3>
      <p>전문가 지식 없이 만든 랜덤 포레스트는 <strong>후보 순위 평가에서 실패</strong>했습니다. 전문가 지식을 받은 코드는 <strong>데이터 로딩에서 멈췄습니다.</strong></p>
      <ol className="davis-flow" aria-label="DAVIS 실험 흐름">
        {davisStages.map(({title}, index) => <li key={title}>
          <span>{index + 1}</span><strong>{title}</strong>
          {index < davisStages.length - 1 && <ArrowRight size={14} aria-hidden="true" />}
        </li>)}
      </ol>
      <details className="evidence-disclosure">
        <summary>두 실행의 단계별 차이 보기</summary>
        <ol className="davis-detail">
          {davisStages.map(({title, withoutKnowledge, withKnowledge}) => <li key={title}>
            <h4>{title}</h4>
            <dl>
              <div><dt>전문가 지식 미제공</dt><dd>{withoutKnowledge}</dd></div>
              <div><dt>전문가 지식 제공</dt><dd>{withKnowledge}</dd></div>
            </dl>
          </li>)}
        </ol>
        <Source href={sourceSection("A5.SS2")}>부록 E.2 · 실제 생성 코드</Source>
        <Source href={sourceSection("S2.T1")}>표 1 · 상위 5개 평가 기준</Source>
      </details>
    </article>
    <article className="evidence-topic" aria-labelledby="bio-evidence-title">
      <p className="kicker">논문에서 관찰 · Figure 3–4</p>
      <h3 id="bio-evidence-title">생물정보학에서 데이터 처리가 어려웠던 이유</h3>
      <p>세포 이미지, 단백질 서열, 유전자 행렬은 <strong>입력 형식과 정답을 연결하는 단위</strong>가 서로 다릅니다.</p>
      <details className="evidence-disclosure">
        <summary>과제 예시와 인간 평가 근거 보기</summary>
        <p>세포 계수는 이미지와 세포 수를, DAVIS는 약물·표적 쌍과 친화도를 맞춰야 합니다. 단일세포 분석에서는 세포×유전자 행렬의 각 행을 올바른 세포 유형과 연결해야 합니다.</p>
        <p>Figure 3에서 생물정보학 데이터 처리 오류율은 약 35%였습니다. Figure 4에서는 전체 분야를 합쳐 실패한 프로그램의 25%가 데이터 로딩에서 50점 미만을 받았습니다.</p>
        <Source href={sourceSection("S4.SS1")}>§4.1 · 분야별 오류</Source>
        <Source href={sourceSection("S4.SS2")}>§4.2 · 인간 평가</Source>
      </details>
    </article>
    <article className="evidence-topic" aria-labelledby="viz-evidence-title">
      <p className="kicker">가능한 해석 · 원인 미검증</p>
      <h3 id="viz-evidence-title">정보 시각화의 오류율이 비교적 낮았던 이유</h3>
      <p>값이 이미 올바르게 계산됐다면, <strong>그 값을 그림으로 표현하는 단계</strong>는 전처리나 모델 학습보다 결정 범위가 좁을 수 있습니다.</p>
      <details className="evidence-disclosure">
        <summary>관찰된 결과와 해석의 한계 보기</summary>
        <p>논문에서는 출력 형식과 저장 점수가 성공군과 실패군을 뚜렷하게 구분하지 못했습니다. 이 결과만으로 Figure 3의 시각화 오류율이 낮았던 원인을 확정할 수는 없습니다.</p>
        <p>잘못 계산한 값도 그림으로 저장할 수 있습니다. 논문은 빈 그림의 실행 검사 통과 가능성을 언급했고, 그림의 품질은 별도로 평가했습니다.</p>
        <Source href={sourceSection("S4")}>§4 · 결과와 한계</Source>
        <Source href={sourceSection("S2.SS3")}>§2.3 · 그림 평가 방식</Source>
      </details>
    </article>
  </div>;
}

function ErrorAnalysis({chapter}: {chapter: string}) {
  const [selected, setSelected] = useState(0);
  const domain = domains[selected];
  return <section id="errors">
    {chapter === "rates" ? <div className="panel chart">
      <div className="panel-head">
        <h3 id="error-chart-title">분야별 오류율</h3>
        <Source href={paper + "/figures/analysis_domain_subtask.png"}>Figure 3 원본 그래프</Source>
      </div>
      <p className="chart-instruction">Claude-3.5-Sonnet · Self-Debug · 전문가 지식 제공 조건입니다. 분야를 선택하면 해석을 볼 수 있습니다.</p>
      <table className="error-matrix" role="table" aria-labelledby="error-chart-title">
        <thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">연구 분야</th>{categories.map(category =>
          <th key={category} role="columnheader" scope="col">{category}</th>
        )}</tr></thead>
        <tbody role="rowgroup">{domains.map((item, index) => {
          const peak = Math.max(...item.values.map(value => value ?? -1));
          return <Fragment key={item.code}><tr role="row" data-domain={item.code} className={index === selected ? "selected" : undefined}>
            <th role="rowheader" scope="row"><button aria-pressed={index === selected} onClick={() => setSelected(index)}>
              <span className="domain-code">{item.code}</span><span>{item.name}</span><ChevronRight size={15} aria-hidden="true" />
            </button></th>
            {item.values.map((value, category) => <td key={categories[category]} role="cell">
              <span className="mobile-label" aria-hidden="true">{categories[category]}</span>
              <span className={value === peak ? "rate rate-peak" : "rate"}>{value === null ? "—" : value.toFixed(1) + "%"}{value === peak && <span className="sr-only"> (분야 내 최고)</span>}{value === null && <span className="sr-only"> 미표시</span>}</span>
              {value !== null && <div className="bar-rail" aria-hidden="true"><div style={{width: (value / 40 * 100) + "%"}} /></div>}
            </td>)}
          </tr>{index === selected && <tr className="mobile-observation" role="row"><td role="cell" colSpan={5}><strong>{item.name} 해석</strong><p>{item.note}</p></td></tr>}</Fragment>;
        })}</tbody>
      </table>
      <aside className="insight" id="domain-observation" aria-live="polite">
        <strong>{domain.name} 해석</strong><p key={domain.code}>{domain.note}</p>
      </aside>
      <p className="fine chart-foot">막대에서 판독한 근사값입니다. 막대의 공통 상한은 40%이며, —는 원본에서 막대가 미표시된 범주입니다. 하위 작업은 중복될 수 있습니다.</p>
    </div> : <FailureEvidence />}
  </section>;
}

function HarnessLab({chapter, detail}: {chapter: string; detail: string}) {
  const [track,setTrack] = useState<keyof typeof plans>("ClinTox");
  const [phase,setPhase] = useState(0);
  const [title, description, output] = plans[track][phase];
  return <section id="harness">
    {chapter === "original" && (detail === "settings" ?
      <section className="trace-page trace-settings" aria-labelledby="trace-title">
        <a className="trace-link" href={sceneHref(scenes[1], "original/inputs")}><ArrowLeft size={16} aria-hidden="true" />공통 입력과 실험 조건</a>
        <h1 id="trace-title" data-chapter-heading tabIndex={-1}>논문 설정과 재현 조건 비교</h1>
        <div className="panel table-wrap">
          <ComparisonTable
            caption="ScienceAgentBench 하네스 비교"
            columns={["하네스", "실행 환경", "피드백", "재현 시 고정할 항목"]}
            rows={original.map(item => ({
              id: item.name,
              heading: <>{item.name}<small>{item.summary}</small><small className="harness-ref">{item.ref}</small></>,
              cells: [item.runtime, item.feedback, item.controls],
            }))}
          />
        </div>
        <div className="link-row">
          <Source href={sourceSection("S0.F1")}>Figure 1 과제와 데이터</Source>
          <Source href={sourceSection("S3")}>§3 실험 설정</Source>
          <Source href={sourceSection("A5.SS1")}>부록 E.1 행동 공간</Source>
          <Source href={sourceSection("A8")}>부록 H 프롬프트</Source>
        </div>
      </section> : <HarnessComparisonFlow detail={detail} />)}
    {chapter === "runbook" && <div className="panel runbook">
      <div className="panel-head"><h3>GPT-6 Luna로 ClinTox 실행</h3><div className="choices" role="group" aria-label="실험 안내 선택">{(Object.keys(plans) as (keyof typeof plans)[]).map(key=><button key={key} aria-pressed={key===track} onClick={()=>setTrack(key)}>{key}</button>)}</div></div>
      <div className="run-grid">
        <label className="mobile-select run-select">실험 단계
          <select value={phase} onChange={event => setPhase(Number(event.target.value))}>
            {phases.map((name, index) => <option key={name} value={index}>{index+1}. {name}</option>)}
          </select>
        </label>
        <ol className="steps">{phases.map((name,i)=><li key={name}><button aria-pressed={phase===i} onClick={()=>setPhase(i)}><span>0{i+1}</span>{name}<ChevronRight size={16} aria-hidden="true"/></button></li>)}</ol>
        <article className="step-detail">
          <h4 aria-live="polite">{title}</h4>
          <p className="step-position">{track} · {phase+1}/{phases.length} 단계</p>
          <p>{description}</p>
          <div className="deliverable"><Check size={17} aria-hidden="true"/><span>남길 산출물</span><strong>{output}</strong></div>
          <div className="step-controls">
            <button aria-disabled={phase===0} onClick={() => setPhase(value => Math.max(0, value-1))}>이전 단계</button>
            <button className="step-primary" aria-disabled={phase===phases.length-1} onClick={() => setPhase(value => Math.min(phases.length-1, value+1))}>다음 단계 <ArrowRight size={16} aria-hidden="true"/></button>
          </div>
        </article>
      </div>
      <details><summary>Windows 준비 점검 명령과 Luna 요청 설정</summary><p className="fine">저장소 루트에서 기존 공식 조건의 입력을 검증합니다. Luna는 별도의 연구 조건에서 Responses API 요청으로 연결합니다. 현재 runner는 gpt-5 계열만 Responses 분기로 보내므로 모델 이름만 바꾸면 Chat Completions 경로를 탑니다.</p><pre className="command">{String.raw`.\.venv-official\python.exe -m test_agent.run_clintox_matrix --dataset clintox --domain-level 1 --thinking-level 1 --prepare-only --no-ledger`}</pre><p className="fine">실험 머신에서 프로젝트 자격 증명을 설정한 뒤 최소 요청으로 모델 접근을 확인합니다.</p><pre className="command">{"from openai import OpenAI\n\nresponse = OpenAI().responses.create(\n    model=\"gpt-6-luna\",\n    input=\"Reply with OK.\",\n    reasoning={\"effort\": \"low\"},\n    store=False,\n)\nprint(response.id, response.usage)"}</pre></details><div className="link-row"><Source href={lunaDocs}>GPT-6 Luna API 명세</Source><Source href={repo+"/blob/main/benchmark/clintox_experiment_matrix.json"}>ClinTox 공식 설정</Source></div>
    </div>}
    {chapter === "replay" && <div className="panel note replay"><h3>실패 로그에서 다음 하네스 설계로</h3><div className="replay-grid">{[
      ["01 / 기록","요청·도구 인자·관찰·코드 diff·종료 상태를 순서대로 저장합니다. 모델과 데이터, 평가기, 환경 버전은 manifest에 남깁니다."],
      ["02 / 분류","입력·전처리·모델·평가·형식·인프라를 구분합니다. 점수와 관계없이 두 검토자가 샘플을 독립 분류하고 의견 차이를 기록합니다."],
      ["03 / 개입","입력 스키마 검사, 검증 전용 피드백, 오류 분류기 중 하나씩 켜고 동일 조건으로 재실행합니다. 평가 전에는 테스트 점수를 노출하지 않습니다."],
      ["04 / 보고","동일 과제·시드의 대응 비교로 점수, 유효 실행률, 복구율과 비용을 함께 보고합니다. 표본이 작으면 원시 결과와 변동 범위를 제시합니다."],
    ].map(([label,body])=><article key={label}><span className="kicker">{label}</span><p>{body}</p></article>)}</div></div>}
  </section>;
}

function Options({chapter}: {chapter: string}) {
  const acl = chapter === "acl";
  const [mobileCandidate, setMobileCandidate] = useState(candidates[0].name);
  const visibleCandidates = candidates.filter(item => !acl || item.acl);
  return <section id="options">
    {chapter !== "review" ? <div className="panel"><div className="panel-head library-head"><h3>{acl ? "ACL 2026 사용 근거" : "실험에 도입할 후보"}</h3></div>
      <label className="mobile-select">비교할 하네스
        <select value={mobileCandidate} onChange={event => setMobileCandidate(event.target.value)}>
          {visibleCandidates.map(item => <option key={item.name}>{item.name}</option>)}
        </select>
      </label>
      <div className={acl ? "table-wrap" : "table-wrap candidate-table"}><ComparisonTable mobileRow={mobileCandidate}
        caption={acl ? "ACL 2026 실험 기준선" : "대표 하네스 비교"}
        columns={["후보 / 원출처", acl ? "ACL 2026 실제 사용" : "특징", "실험에서 검증할 것", acl ? "원출처 인용 수" : "도입에 필요한 것"]}
        rows={visibleCandidates.map(item => ({
          id: item.name,
          heading: <>{item.name}<small>{item.type}</small><Source href={item.url}>{item.citation}</Source></>,
          cells: [
            acl && item.aclUrl ? <Source href={item.aclUrl}>{item.acl}</Source> : item.mechanism,
            item.reason,
            acl ? <Source href={"https://openalex.org/" + item.index}>{item.count}건 · OpenAlex</Source> : item.cost,
          ],
        }))}
      /></div>
      <p className="fine library-foot">{acl ? "2026-11-04 조회한 OpenAlex arXiv DOI 레코드의 누적 인용 건수입니다. 버전 병합 여부에 따라 달라질 수 있으며, ACL 전체 사용 빈도나 인용 상위 순위는 집계하지 않았습니다." : "OpenHands·SWE-agent는 실행 정책을 바꾸는 후보, Agentless는 고정 절차 기준선, Inspect AI는 공통 채점과 기록을 담당할 수 있습니다."}</p>
    </div> : <div className="panel note reviewer"><h3>비교를 설득력 있게 만드는 증거</h3><p>OpenHands로 원 논문과의 연속성을 확보하고, 고정 절차 기준선으로 자율 도구 선택의 추가 효과를 검증합니다. 같은 Luna 모델·분할·예산에서 실행 환경과 평가기를 맞춘 뒤, 성공한 사례와 실패한 사례를 함께 공개하면 어떤 개입이 왜 효과가 있었는지 검토할 수 있습니다.</p><Source href="https://aclanthology.org/2026.findings-acl.1330/">ACL Findings · 에이전트 평가 서베이</Source></div>}
  </section>;
}

function readNotes(): Record<string, string> {
  try {
    const saved = JSON.parse(window.localStorage.getItem(notesKey) ?? "{}");
    if (!saved || typeof saved !== "object" || Array.isArray(saved)) return {};
    return Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    return {};
  }
}

function ResearchMap({chapter}: {chapter: string}) {
  const [question,setQuestion] = useState(0);
  const [answers, setAnswers] = useState(readNotes);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = questions[question];

  function saveAnswer(value: string) {
    const next = {...answers, [current.group]: value};
    setAnswers(next);
    try {
      window.localStorage.setItem(notesKey, JSON.stringify(next));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }
  return <section id="map">
    {chapter === "timeline" && <LineageMap />}
    {chapter === "followups" && <FollowupMap />}
    {chapter === "abstract" && <AbstractReading />}
    {chapter === "disciplines" && <DisciplineMap />}
    {chapter === "notes" && <div className="panel note question"><h3>{current.group}</h3><p className="fine">논문 읽기 질문 {question+1} / {questions.length}</p><label htmlFor="research-answer">{current.prompt}</label><textarea id="research-answer" rows={3} value={answers[current.group] ?? ""} onChange={event => saveAnswer(event.target.value)} placeholder="관찰한 사실, 대안 설명, 근거 링크를 메모하세요."/><div className="panel-head"><span className="fine" role="status">{saveFailed ? "이 브라우저의 저장 공간을 사용할 수 없어 현재 화면에만 메모가 남습니다." : "메모는 이 브라우저에 자동 저장됩니다."}</span><div className="step-controls"><button disabled={question===0} onClick={()=>setQuestion(question-1)}>이전 질문</button><button onClick={()=>setQuestion((question+1)%questions.length)}>{question===questions.length-1 ? "첫 질문으로" : "다음 질문"}<ArrowRight size={16} aria-hidden="true"/></button></div></div></div>}
  </section>;
}

function ScenePreview({scene}: {scene: Scene}) {
  return <div className={"scene-preview preview-" + scene.id} aria-hidden="true">
    <span className="preview-index">{scene.number} / {scene.id === "errors" ? "FIGURE 03" : scene.tag}</span>
    {scene.id === "errors" && <div className="preview-bars">{domains.map(domain =>
      <div key={domain.code}>
        <small>{domain.code}</small>
        <span style={{height: Math.max(...domain.values.map(value => value ?? 0)) / 40 * 100 + "%"}} />
      </div>
    )}</div>}
    {scene.id === "harness" && <div className="preview-loop"><span>INPUT</span><ArrowRight /><span>AGENT</span><ArrowRight /><span>EVAL</span></div>}
    {scene.id === "options" && <div className="preview-labels">{candidates.map(candidate => <span key={candidate.name}>{candidate.name}</span>)}</div>}
    {scene.id === "hypothesis" && <div className="preview-loop"><span>목표</span><ArrowRight /><span>실행</span><ArrowRight /><span>진단·복구</span></div>}
    {scene.id === "today" && <div className="preview-loop"><span>전처리</span><ArrowRight /><span>검증</span><ArrowRight /><span>학습</span></div>}
    {scene.id === "map" && <div className="preview-timeline">{["2009", "2022", "2024", "2025"].map(year => <span key={year}><i />{year}</span>)}</div>}
  </div>;
}

const todayScene = scenes[5];

function ResearchIndex() {
  return <div className="research-index">
    <div className="index-intro">
      <span className="index-icon"><FlaskConical size={32} aria-hidden="true" /></span>
      <h1>과학 에이전트<br /> 연구 노트</h1>
      <p>실패가 집중되는 작업을 찾고, GPT-6 Luna와 ClinTox로 검증할 실험을 설계합니다.</p>
      <div className="index-meta"><span><b>102</b> 과제</span><span><b>4</b> 연구 분야</span></div>
      <div className="index-actions">
        <a className="index-primary" href={sceneHref(todayScene)}>오늘 실험 보기 <ArrowRight size={16} aria-hidden="true" /></a>
        <Source href={paper}>원 논문</Source>
      </div>
    </div>
    <div className="scene-grid" aria-label="연구 주제">
      {scenes.map(scene => <a className="scene-card" id={"scene-" + scene.id} key={scene.id} href={sceneHref(scene)}>
        <ScenePreview scene={scene} />
        <div className="scene-caption">
          <span className="scene-signal">{scene.signal}</span>
          <h2>{scene.title}</h2>
          <span className="scene-open"><ArrowUpRight size={19} aria-hidden="true" /></span>
        </div>
      </a>)}
    </div>
  </div>;
}

function ResearchCase({scene, chapter, detail}: {scene: Scene; chapter: readonly [string, string]; detail: string}) {
  const chapterId = chapter[0];
  const isHarnessComparison = scene.id === "harness" && chapterId === "original";
  const isToday = scene.id === "today";
  return <div className="case-layout">
    <aside className="case-dock">
      <nav aria-label="연구 주제">
        {scenes.map(item => <a key={item.id} href={sceneHref(item)} aria-current={item.id === scene.id ? "location" : undefined}>
          <span>{item.number}</span>{item.title}
        </a>)}
      </nav>
    </aside>
    <div className={isToday ? "case-stage case-stage-today" : "case-stage"} key={scene.id}>
      {!isToday && !isHarnessComparison && <header className={"case-cover cover-" + scene.id}>
        <div className="case-copy">
          <h1>{scene.title}</h1>
          <p>{scene.description}</p>
        </div>
      </header>}
      {scene.chapters.length > 1 && <nav className="chapter-nav" aria-label="주제의 장">
        {scene.chapters.map(([key, title]) => <a key={key} href={sceneHref(scene, key)} aria-current={key === chapterId ? "location" : undefined}>{title}</a>)}
      </nav>}
      <div className="case-content">
        {!isToday && !isHarnessComparison && <h2 className="sr-only" data-chapter-heading tabIndex={-1}>{chapter[1]}</h2>}
        {scene.id === "errors" && <ErrorAnalysis chapter={chapterId} />}
        {scene.id === "harness" && <HarnessLab chapter={chapterId} detail={detail} />}
        {scene.id === "options" && <Options key={chapterId} chapter={chapterId} />}
        {scene.id === "map" && <ResearchMap chapter={chapterId} />}
        {scene.id === "hypothesis" && <HypothesisLab chapter={chapterId} />}
        {isToday && <TodayExperiment />}
      </div>
    </div>
  </div>;
}

function App() {
  const [hash, setHash] = useState(() => window.location.hash);
  const route = readScene(hash);
  const previousHash = useRef(hash);

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    document.title = route ? route.scene.title + " · ScienceAgent" : "ScienceAgent | 연구 노트";
    if (hash === previousHash.current) return;

    const previous = readScene(previousHash.current);
    previousHash.current = hash;
    window.scrollTo({top: 0, behavior: "instant"});
    const focus = route
      ? document.querySelector<HTMLElement>("[data-chapter-heading]")
      : document.getElementById("scene-" + (previous?.scene.id ?? ""));
    focus?.focus({preventScroll: true});
  }, [hash, route]);

  return <>
    <a className="skip" href="#content" onClick={event => { event.preventDefault(); document.getElementById("content")?.focus(); }}>본문으로 건너뛰기</a>
    <header className="topbar">
      <div className="topbar-inner">
        <a href="#playground" className="brand"><span className="brand-mark"><FlaskConical size={17} aria-hidden="true"/></span>ScienceAgent<span className="brand-label">연구 노트</span></a>
        {route && <a href="#playground" className="all-scenes"><Layers3 size={16} aria-hidden="true" />전체 주제</a>}
      </div>
    </header>
    <main id="content" tabIndex={-1}>{route ? <ResearchCase {...route} /> : <ResearchIndex />}</main>
  </>;
}

createRoot(document.getElementById("root")!).render(<App />);
