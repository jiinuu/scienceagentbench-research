import { useState } from "react";
import { ArrowUpRight, ChartNoAxesCombined, ChevronRight, FlaskConical, GitFork, ScanSearch } from "lucide-react";
import { paper } from "./research-data";
import { followupBranches, type Followup } from "./research-followups";
import "./research-followup-map.css";

const branchIcons = [ScanSearch, ChartNoAxesCombined, GitFork];
const relationLabels = {cited: "직접 인용·비교", related: "주제상 연결"};
const rowHeight = 104;
const mapHeight = followupBranches.length * rowHeight;
const rootY = mapHeight / 2;

function BranchWires({selected}: {selected: Followup}) {
  return <svg className="followup-wires" viewBox={"0 0 1000 " + mapHeight} preserveAspectRatio="none" aria-hidden="true">
    {followupBranches.map((branch, index) => {
      const centerY = index * rowHeight + rowHeight / 2;
      const trunk = "M 220 " + rootY + " C 272 " + rootY + " 253 " + centerY + " 305 " + centerY;
      const active = branch.studies.includes(selected);
      return <g key={branch.id} data-branch={branch.id}>
        <path d={trunk} className="followup-trunk" data-active={active} vectorEffect="non-scaling-stroke" />
        {branch.studies.map((study, studyIndex) => {
          const endY = centerY + (studyIndex === 0 ? -25 : 25);
          const branchPath = "M 555 " + centerY + " C 600 " + centerY + " 595 " + endY + " 640 " + endY;
          const isSelected = study === selected;
          return <g key={study.id}>
            <path d={branchPath} className="followup-wire" data-link={study.link} data-active={isSelected} vectorEffect="non-scaling-stroke" />
            {isSelected && <path d={trunk + " " + branchPath} className="followup-trace"
              pathLength={1} vectorEffect="non-scaling-stroke" />}
          </g>;
        })}
      </g>;
    })}
  </svg>;
}

export function FollowupMap() {
  const [selected, setSelected] = useState(() => followupBranches[1].studies[1]);
  const activeBranch = followupBranches.find(branch => branch.studies.includes(selected));

  return <section className="followup-map panel" aria-labelledby="followup-title">
    <header className="followup-head">
      <h3 id="followup-title">ScienceAgentBench 이후의 연구</h3>
      <p>논문을 선택하면 어떤 한계에서 출발해 무엇을 새로 평가했는지 볼 수 있습니다.</p>
    </header>
    <div className="followup-layout">
      <figure className="followup-figure">
        <div className="followup-columns" aria-hidden="true">
          <span>기준 논문</span><span>남은 질문</span><span>관련 연구</span>
        </div>
        <div className="followup-graph">
          <BranchWires selected={selected} />
          <div className="followup-root">
            <FlaskConical size={17} aria-hidden="true" />
            <strong>Science<wbr />AgentBench</strong>
            <span>ICLR 2025</span>
            <small>과학 과제 102개<br />실행 코드와 산출물 평가</small>
          </div>
          {followupBranches.map((branch, index) => {
            const Icon = branchIcons[index];
            return <section className="followup-row" key={branch.id} data-branch={branch.id}
              data-active={activeBranch === branch} aria-labelledby={"followup-branch-" + branch.id}>
              <div className="followup-gap">
                <Icon size={16} aria-hidden="true" />
                <h4 id={"followup-branch-" + branch.id}>{branch.title}</h4>
                <small>{branch.summary}</small>
              </div>
              <ul className="followup-studies">
                {branch.studies.map(study => <li key={study.id}>
                  <button type="button" aria-pressed={selected === study} aria-label={study.name + " · " + study.date + " · " + relationLabels[study.link]} aria-controls="followup-detail" onClick={() => setSelected(study)}>
                    <span><strong>{study.name}</strong><small>{study.date}</small></span>
                    <ChevronRight size={15} aria-hidden="true" />
                  </button>
                </li>)}
              </ul>
            </section>;
          })}
        </div>
        <figcaption className="followup-caption">
          <div className="followup-legend">
            <span><i aria-hidden="true" />직접 인용·비교</span>
            <span><i className="followup-dashed" aria-hidden="true" />주제상 연결</span>
          </div>
          <p>가지는 평가 질문별로 묶었고, 날짜는 논문 공개 월입니다.</p>
          <a className="source" href={paper + "#A1"} target="_blank" rel="noreferrer">
            기준 논문의 범위 · 부록 A <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </figcaption>
      </figure>
      <article className="followup-detail" id="followup-detail" data-branch={activeBranch?.id} aria-labelledby="followup-detail-name">
        <p className="sr-only" role="status">{selected.name} · {selected.question}</p>
        <div className="followup-detail-content" key={selected.id}>
          <div className="followup-detail-meta">
            <span className="followup-relation">{relationLabels[selected.link]}</span>
            <span>{selected.venue}</span>
          </div>
          <h4 id="followup-detail-name">{selected.name}</h4>
          <p className="followup-question">{selected.question}</p>
          <dl className="followup-evidence">
            <div><dt>출발점</dt><dd>{selected.gap}</dd></div>
            <div><dt>새 평가 방식</dt><dd>{selected.response}</dd></div>
            <div><dt>근거와 적용 범위</dt><dd>{selected.boundary}</dd></div>
          </dl>
          <div className="followup-sources">
            {selected.sources.map(([label, url]) => <a key={url} className="source" href={url} target="_blank" rel="noreferrer">
              {label}<ArrowUpRight size={13} aria-hidden="true" />
            </a>)}
          </div>
        </div>
      </article>
    </div>
  </section>;
}
