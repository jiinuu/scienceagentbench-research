import { useState, type ReactNode } from "react";
import { ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { abstractReading, branches, destination, disciplinePaths, piBench, root, type LineageNode } from "./research-lineage";
import { paper } from "./research-data";
import "./research-lineage.css";

function PaperLink({href, children}: {href: string; children: ReactNode}) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">
    {children}<ArrowUpRight size={13} aria-hidden="true" />
  </a>;
}

const rowCenters = [60, 180, 300];
const columns = [30.5, 49.7, 69];

function LineageDetail({node}: {node: LineageNode}) {
  return <article className="lineage-detail-body">
    <h3>{node.title}</h3>
    <p className="lineage-date">{node.date} · {node.relation}</p>
    <dl className="lineage-evidence">
      <div><dt>{node.id === "pi-bench" ? "무엇을 평가하나" : node.id === "sab" ? "논문의 제안" : "무엇을 했나"}</dt><dd>{node.contribution}</dd></div>
      <div><dt>{node.id === "pi-bench" ? "출발한 한계" : node.id === "sab" ? "출발점" : "남은 평가 질문"}</dt><dd>{node.limit}</dd></div>
      <div><dt>{node.id === "pi-bench" ? "이 지도에서의 관계 · 편집상 비교" : node.id === "sab" ? "설계로 옮긴 방법" : "ScienceAgentBench와의 관계"}</dt><dd>{node.response}</dd></div>
    </dl>
    <div className="lineage-sources">{node.sources.map(([label, url]) =>
      <PaperLink key={label} href={url}>{label}</PaperLink>
    )}</div>
  </article>;
}

export function LineageMap() {
  const [node, setNode] = useState(destination);
  const active = branches.find(branch => branch.nodes.some(item => item.id === node.id))?.id;

  function nodeButton(item: LineageNode, x: number, y: number, tone: string) {
    return <button key={item.id} className={"lineage-node " + tone} style={{left: x + "%", top: y + "%"}}
      aria-pressed={node.id === item.id} aria-controls="lineage-evidence" onClick={() => setNode(item)}>
      <strong>{item.title}</strong><span>{item.date}</span>
    </button>;
  }

  return <>
    <div className="lineage-layout">
      <div className="lineage-canvas panel">
        <div className="lineage-canvas-head">
          <h3>ScienceAgentBench에 이른 세 갈래</h3>
          <p>노드를 선택하면 기여, 남은 질문, 원 논문과의 관계를 확인할 수 있습니다.</p>
        </div>
        <div className="lineage-plot" aria-label="ScienceAgentBench 선행연구 지도">
          <svg className="lineage-wires" viewBox="0 0 1000 360" preserveAspectRatio="none" aria-hidden="true">
            {branches.map((branch, index) => {
              const y = rowCenters[index];
              const start = branch.nodes.length === 2 ? 411 : 220;
              const theme = "M 178 180 C 200 180 194 " + y + " 221 " + y + " H " + start
                + (branch.nodes.length === 3 ? " M 389 " + y + " H 412" : "") + " M 581 " + y + " H 605";
              const join = "M 775 " + y + " C 800 " + y + " 790 180 814 180";
              return <g key={branch.id} data-branch={branch.id} data-active={active === branch.id}>
                <path className="wire-theme" d={theme} vectorEffect="non-scaling-stroke"/>
                <path className="wire-cited" d={join} vectorEffect="non-scaling-stroke"/>
                {active === branch.id && <path className="wire-trace" d={join} pathLength={1} vectorEffect="non-scaling-stroke" />}
              </g>;
            })}
          </svg>
          {nodeButton(root, 9.5, 50, "node-root")}
          {branches.map((branch, index) => <div className="lineage-lane" key={branch.id} data-branch={branch.id}>
            <span className="lineage-lane-label" style={{top: [1, 34, 67][index] + "%"}}>{branch.name}</span>
            {branch.nodes.map((item, position) =>
              nodeButton(item, columns[position + (3 - branch.nodes.length)], rowCenters[index] / 3.6, "node-branch")
            )}
          </div>)}
          {nodeButton(destination, 90.2, 50, "node-destination")}
        </div>
        <div className="lineage-legend">
          <span><i className="legend-theme" aria-hidden="true" />편집상 묶은 흐름</span>
          <span><i aria-hidden="true" />원 논문에 명시된 관계</span>
        </div>
        <p className="lineage-method">왼쪽은 개념적 뿌리입니다. 점선은 논문 간 직접 계승을 뜻하지 않으며, 날짜는 공개 시점 중심입니다.</p>
        <div className="lineage-related">
          <div><strong>2026 · 관련 평가 연구</strong><p>숨은 요구의 발견까지 평가 범위를 넓혀 보기</p></div>
          <button className="lineage-related-node" aria-pressed={node.id === piBench.id}
            aria-controls="lineage-evidence" onClick={() => setNode(piBench)}>
            <span><strong>π-Bench</strong><small>능동성 · 과제 완성도</small></span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      <aside id="lineage-evidence" className="lineage-detail panel" aria-live="polite">
        <LineageDetail key={node.id} node={node}/>
      </aside>
    </div>
  </>;
}

export function AbstractReading() {
  return <div className="paper-reading panel">
    <div className="paper-reading-head">
      <h3>초록에서 본 연구의 논리</h3>
      <PaperLink href="https://arxiv.org/abs/2410.05080v2">초록 원문</PaperLink>
    </div>
    <ol className="abstract-outline">
      {abstractReading.map(({title, body, source}, index) => <li key={title}>
        <span className="reading-number" aria-hidden="true">{String(index+1).padStart(2, "0")}</span>
        <div><h4>{title}</h4><p>{body}</p><PaperLink href={source[1]}>{source[0]}</PaperLink></div>
      </li>)}
    </ol>
  </div>;
}

export function DisciplineMap() {
  const [selected, setSelected] = useState(0);
  const field = disciplinePaths[selected];
  return <div className="discipline-layout panel">
    <div className="discipline-overview">
      <h3>네 분야의 과제는 어디서 왔나</h3>
      <p>부록 I에 실린 분야별 참고 자료와 부록 C의 대표 과제를 함께 표시합니다. 두 항목이 항상 같은 코드 예제에서 나왔음을 뜻하지는 않습니다.</p>
      <div className="discipline-tree" aria-label="연구 분야 선택">
        <div className="discipline-origin">공개 연구<br/>자료·코드</div>
        <div className="discipline-branches">
          {disciplinePaths.map((item, index) => <button key={item.name} aria-pressed={selected === index}
            aria-controls="discipline-evidence" onClick={() => setSelected(index)}>
            <strong>{item.name}</strong><span>{item.data}</span>
          </button>)}
        </div>
      </div>
    </div>
    <div className="discipline-evidence" id="discipline-evidence" aria-live="polite">
      <h3>{field.name}</h3>
      <ol className="discipline-stages" key={field.name}>
        <li><strong>분야 참고 자료 · {field.sourceName}</strong><p>{field.sourceContext}</p></li>
        <li><strong>논문의 예시 과제</strong><p>{field.task}</p></li>
        <li><strong>제출 산출물 또는 평가 기준</strong><p>{field.output}</p></li>
      </ol>
      <div className="lineage-sources">{[field.source, field.appendix, field.example].map(([label, url]) =>
        <PaperLink key={label} href={url}>{label}</PaperLink>
      )}</div>
    </div>
    <div className="discipline-provenance">
      <span><ArrowDownRight size={16} aria-hidden="true" /> 44편의 출판물 · 102개 과제 · 전문가 9명</span>
      <PaperLink href={paper + "#S2.SS2"}>과제 주석과 검증 · §2.2</PaperLink>
    </div>
  </div>;
}
