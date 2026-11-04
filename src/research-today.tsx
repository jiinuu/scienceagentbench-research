import { useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { paper } from "./research-data";
import "./research-today.css";

const runLog = "https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/blob/main/docs/run-logs/g56-20260720T074809Z/failures/README.md";
const datawisePaper = "https://aclanthology.org/2025.emnlp-main.58/";
const interpreterPaper = "https://aclanthology.org/2025.findings-acl.1016/";

function Reference({ href, children }: { href: string; children: ReactNode }) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">
    {children}<ArrowUpRight size={13} aria-hidden="true" />
  </a>;
}

function Flow({ steps }: { steps: readonly string[] }) {
  return <ol className="today-flow" role="list" aria-label="실행 순서">
    {steps.map((step, index) => <li key={step}>
      {index > 0 && <ArrowRight size={14} aria-hidden="true" />}{step}
    </li>)}
  </ol>;
}


export function TodayExperiment({ chapter }: { chapter: string }) {
  if (chapter === "candidates") return <TodayCandidateReview />;
  if (chapter === "comparison") return <TodayComparison />;
  return <div className="today-experiment today-overview">
    <header className="today-heading">
      <div className="today-context"><span>GPT-6 Luna × ClinTox</span><span>실행 예정</span></div>
      <h1 data-chapter-heading tabIndex={-1}>전처리 실패를 복구해 학습까지</h1>
    </header>
    <section className="today-evidence today-columns" aria-label="실험 배경">
      <article>
        <p className="today-source-label">논문에서 발견한 문제 · 계산화학</p>
        <h2>모델 개발 약 35% · 데이터 처리 약 26%</h2>
        <p>이 두 작업을 포함한 과제에서 오류가 두드러졌습니다.</p>
      </article>
      <article>
        <p className="today-source-label">팀 실행에서 확인한 문제 · ClinTox</p>
        <h2>학습 전 라벨 전처리에서 3건 중단</h2>
        <p>48개 조건의 첫 시도에서 난 실패가 모두 이 단계에 집중됐습니다.</p>
      </article>
    </section>
    <section className="today-shortlist" aria-labelledby="today-shortlist-title">
      <h2 id="today-shortlist-title">이번 실험에서 비교할 두 방법</h2>
      <div className="today-columns">
        <article>
          <div className="today-shortlist-name"><h3>DatawiseAgent</h3><span className="today-recommended">우선 추천</span></div>
          <p className="today-shortlist-purpose">같은 오류가 반복될 때, 복구하고 기록 정리하기</p>
          <Flow steps={["계획", "실행·복구", "결과 정리"]} />
          <p>실패 코드를 수정하고 실행 기록을 정리해 학습까지 이어가는지 확인합니다.</p>
        </article>
        <article>
          <div className="today-shortlist-name"><h3>Data Interpreter</h3></div>
          <p className="today-shortlist-purpose">라벨·분자 특징·학습의 연결을 유지하기</p>
          <Flow steps={["작업 그래프", "실행·검증", "계획 갱신"]} />
          <p>앞 단계의 결과를 반영해 코드와 계획을 수정하며 학습에 도달하는지 비교합니다.</p>
        </article>
      </div>
    </section>
    <footer className="today-overview-footer">
      <details className="today-details">
        <summary><ChevronDown size={16} aria-hidden="true" /> 배경 근거와 공통 조건</summary>
        <dl>
          <div>
            <dt>오류율을 읽는 기준</dt>
            <dd>논문 수치는 Claude 3.5 Sonnet에 Self-Debug와 전문가 지식을 적용한 계산화학 분야 집계입니다. 모델 개발은 분류기 설정·학습·예측을 포함합니다. 팀의 첫 실패 3건은 읽기 전용 라벨 배열을 수정하다 발생했습니다.</dd>
            <dd className="today-references"><Reference href={paper + "#S4.SS1"}>논문 Figure 3</Reference><Reference href={runLog}>팀 실행 기록 · 레포 권한 필요</Reference></dd>
          </div>
          <div>
            <dt>비교 조건</dt>
            <dd>같은 Luna 모델·추론 설정, ClinTox L2b 과제, 분할·채점기와 토큰·시간·재시도 예산을 사용합니다. 오류 복구, 학습 도달, 최종 점수와 비용을 기록합니다.</dd>
          </div>
        </dl>
      </details>
      <a className="index-primary" href="#today/comparison">두 하네스 자세히 비교 <ArrowRight size={16} aria-hidden="true" /></a>
    </footer>
  </div>;
}

function TodayComparison() {
  const [comparison, setComparison] = useState<"candidates" | "baseline">("candidates");
  return <div className="today-experiment">
    <header className="today-heading">
      <div className="today-context"><span>오늘 실험 · 상세 비교</span><span>GPT-6 Luna × ClinTox</span></div>
      <h1 data-chapter-heading tabIndex={-1}>두 하네스의 복구 방식</h1>
    </header>
    <section className="today-comparison" aria-labelledby="today-comparison-heading">
      <div className="today-comparison-heading">
        <h2 id="today-comparison-heading">{comparison === "candidates" ? "오늘 비교할 두 하네스" : "기존 CodeAct와의 차이"}</h2>
        <div className="today-comparison-switch" role="group" aria-label="비교 관점">
          <button id="today-candidates-button" type="button" aria-pressed={comparison === "candidates"} aria-controls="today-candidates" onClick={() => setComparison("candidates")}>오늘의 두 후보</button>
          <button id="today-baseline-button" type="button" aria-pressed={comparison === "baseline"} aria-controls="today-baseline" onClick={() => setComparison("baseline")}>기존 CodeAct와 차이</button>
        </div>
      </div>
      <div className="today-table-wrap" id="today-candidates" hidden={comparison !== "candidates"}>
        <table className="today-table" aria-labelledby="today-candidates-button">
          <caption className="sr-only">DatawiseAgent와 Data Interpreter의 출처, 실행 구조와 ClinTox 적용 비교</caption>
          <thead>
            <tr>
              <th scope="col">비교 기준</th>
              <th scope="col">
                <div className="today-harness-name">DatawiseAgent <span className="today-recommended">우선 추천</span></div>
                <span className="today-venue">EMNLP 2025 · 본회의</span>
              </th>
              <th scope="col">
                <div className="today-harness-name">Data Interpreter</div>
                <span className="today-venue">ACL 2025 · Findings</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">해결할 한계</th>
              <td><strong>실행 오류의 반복과 누적</strong><p>실패를 복구하고, 잘못된 실행 기록이 이후 판단에 쌓이는 문제를 다룹니다.</p></td>
              <td><strong>복잡한 단계 의존관계</strong><p>중간 데이터와 실행 결과에 맞춰 전처리·특징 생성·학습 계획을 조정합니다.</p></td>
            </tr>
            <tr>
              <th scope="row">실행 구조</th>
              <td><Flow steps={["계획", "점진적 실행", "오류 수정", "결과 정리"]} /><p>실행 피드백에 따라 다음 단계로 가거나 현재 작업의 접근을 바꿉니다.</p></td>
              <td><Flow steps={["작업 그래프", "실행·검증", "코드·계획 갱신"]} /><p>단계별 결과와 의존관계를 유지하며 코드를 실행하고 수정합니다.</p></td>
            </tr>
            <tr>
              <th scope="row">ClinTox 적용<small>이번 실험 가설</small></th>
              <td><strong>라벨 오류를 복구해 학습까지 이어갈까?</strong><p>전처리 오류를 수정하고 복구 결과를 다음 행동에 반영하는지 관찰합니다.</p></td>
              <td><strong>라벨·특징·학습의 연결을 지킬까?</strong><p>전처리 결과가 다음 단계에 적합한지 확인하며 계획을 조정하는지 관찰합니다.</p></td>
            </tr>
            <tr>
              <th scope="row">논문·코드</th>
              <td><div className="today-references"><Reference href={datawisePaper}>논문</Reference><Reference href="https://github.com/zimingyou01/DatawiseAgent">공개 구현</Reference></div></td>
              <td><div className="today-references"><Reference href={interpreterPaper}>논문</Reference><Reference href="https://github.com/FoundationAgents/MetaGPT/blob/main/metagpt/roles/di/data_interpreter.py">공개 구현</Reference></div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="today-table-wrap" id="today-baseline" hidden={comparison !== "baseline"}>
        <table className="today-table" aria-labelledby="today-baseline-button">
          <caption className="sr-only">DatawiseAgent와 ScienceAgentBench에서 사용한 OpenHands CodeAct v1.9 비교</caption>
          <thead>
            <tr>
              <th scope="col">비교 기준</th>
              <th scope="col"><div className="today-harness-name">DatawiseAgent</div><span className="today-venue">새 후보 · 복구 절차와 기록 정리</span></th>
              <th scope="col"><div className="today-harness-name">OpenHands CodeAct</div><span className="today-venue">기존 세 번째 하네스 · 논문의 v1.9</span></th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">기본 진행</th>
              <td><Flow steps={["계획", "실행", "오류 수정", "결과 정리"]} /><p>하네스가 네 상태 사이의 전환을 관리합니다.</p></td>
              <td><Flow steps={["행동 선택", "도구 실행", "관찰", "다음 행동"]} /><p>모델이 실행 결과를 보고 다음 행동을 선택합니다.</p></td>
            </tr>
            <tr>
              <th scope="row">오류 발생</th>
              <td><strong>오류 수정 상태로 전환</strong><p>실행 오류가 전환 조건이 되고, 해당 단계에서 코드를 수정합니다.</p></td>
              <td><strong>오류를 관찰하고 다음 행동 선택</strong><p>모델이 관련 코드를 조사하고 수정·재실행할 수 있습니다.</p></td>
            </tr>
            <tr>
              <th scope="row">수정 후 기록</th>
              <td><strong>성공 코드 또는 실패 진단으로 정리</strong><p>잘못된 코드와 디버깅 기록을 정리한 결과로 교체하고 작업을 이어갑니다.</p></td>
              <td><strong>행동과 관찰을 바탕으로 계속 진행</strong><p>실행 결과를 다음 판단에 반영합니다. DatawiseAgent는 이 과정에 별도의 결과 정리 단계를 둡니다.</p></td>
            </tr>
            <tr>
              <th scope="row">근거 문헌</th>
              <td><div className="today-references"><Reference href="https://aclanthology.org/2025.emnlp-main.58.pdf#page=5">§3.3 · 복구와 결과 정리</Reference></div></td>
              <td><div className="today-references"><Reference href={paper + "#S3"}>ScienceAgentBench §3</Reference></div></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <footer className="today-footer">
      <details className="today-details">
        <summary><ChevronDown size={16} aria-hidden="true" /> 선택 근거와 실험 조건</summary>
        <dl>
          <div>
            <dt>DatawiseAgent를 먼저 보는 이유</dt>
            <dd>CodeAct와 DatawiseAgent 모두 코드를 실행하고 수정할 수 있습니다. DatawiseAgent의 명시적인 복구 절차와 기록 정리가 반복 실패를 줄일 수 있다는 가설로 우선 비교합니다. 논문 Table 5에서 GPT-4o mini의 DSBench 모델링 과제 성공률은 전체 시스템 98.64%, 코드 복구 모듈 제거 시 87.84%였습니다. Luna × ClinTox의 효과는 이번 실험에서 검증합니다.</dd>
            <dd className="today-references"><Reference href="https://aclanthology.org/2025.emnlp-main.58.pdf#page=7">Table 5 · 복구 모듈 제거 실험</Reference></dd>
          </div>
          <div>
            <dt>논문 전체 제목과 방법론</dt>
            <dd>DatawiseAgent: A Notebook-Centric LLM Agent Framework for Adaptive and Robust Data Science Automation. §3.3과 Figure 3에서 점진적 실행, 오류 수정, 결과 정리와 계획 전환을 설명합니다.</dd>
            <dd>Data Interpreter: An LLM Agent for Data Science. 작업 의존관계를 그래프로 표현하고, 실행 피드백으로 단계별 코드와 계획을 갱신합니다.</dd>
            <dd className="today-references"><Reference href="https://aclanthology.org/2025.emnlp-main.58.pdf#page=5">DatawiseAgent · Figure 3</Reference><Reference href="https://arxiv.org/html/2402.18679v4#S3">Data Interpreter · 방법론 사전공개본</Reference></dd>
          </div>
          <div>
            <dt>오류율과 실행 기록</dt>
            <dd>논문 수치는 Claude 3.5 Sonnet에 Self-Debug와 전문가 지식을 적용한 계산화학 분야 집계입니다. 팀 실행에서는 읽기 전용 배열에 라벨 값을 쓰는 중 오류가 났습니다.</dd>
            <dd className="today-references"><Reference href={paper + "#S4.SS1"}>논문 Figure 3</Reference><Reference href={runLog}>팀 실행 기록 · 레포 권한 필요</Reference></dd>
          </div>
          <div>
            <dt>CodeAct 대비 검증할 질문과 공통 조건</dt>
            <dd>같은 Luna와 예산에서 명시적인 복구 절차와 기록 정리가 CodeAct보다 학습 도달률을 높이는지 검증합니다. ClinTox L2b 과제, 모델·추론 설정, 데이터 분할과 채점기를 공통으로 고정합니다. 토큰·실행 시간·재시도 예산을 맞추고, 오류 탐지 단계, 복구 여부, 학습 도달 여부, 최종 채점 결과와 CT_TOX의 F1·AP를 기록합니다. Luna 연결과 채점용 산출물 저장은 각 공개 구현에 맞춰 준비합니다.</dd>
          </div>
        </dl>
      </details>
      <a className="index-primary today-runbook" href="#harness/runbook">실행 절차 보기 <ArrowRight size={16} aria-hidden="true" /></a>
    </footer>
  </div>;
}

function TodayCandidateReview() {
  return <div className="today-experiment today-review">
    <header className="today-heading">
      <div className="today-context"><a className="source" href="#today/plan">오늘 실험으로 돌아가기</a><span>ClinTox · 후보 검토</span></div>
      <h1 data-chapter-heading tabIndex={-1}>다른 후보와 선정 이유</h1>
      <p className="today-review-intro">전처리 실패를 복구하고 학습까지 이어가는 구조를 우선 비교합니다. 아래의 선정 판단은 이번 Luna × ClinTox 실험 목적에 따른 것입니다.</p>
    </header>
    <div className="today-table-wrap">
      <table className="today-review-table">
        <caption className="sr-only">ClinTox 실험을 위한 하네스 논문과 선정 이유</caption>
        <thead><tr><th scope="col">후보와 원문</th><th scope="col">이번 위치</th><th scope="col">논문의 구조</th><th scope="col">선정 이유와 검토할 실험</th></tr></thead>
        <tbody>
          <tr>
            <th scope="row"><Reference href={datawisePaper}>DatawiseAgent</Reference><small>EMNLP 2025 · 본회의</small></th>
            <td><span className="today-recommended">선정 · 우선</span></td>
            <td>계획·점진적 실행·오류 수정·결과 정리를 상태 전환으로 관리합니다.</td>
            <td><strong>복구 절차와 기록 정리의 효과</strong><p>라벨 전처리 실패를 복구해 학습에 도달하는지, 같은 오류가 반복되는지 확인합니다.</p></td>
          </tr>
          <tr>
            <th scope="row"><Reference href={interpreterPaper}>Data Interpreter</Reference><small>ACL 2025 · Findings</small></th>
            <td><span className="today-recommended">선정 · 비교</span></td>
            <td>작업 의존관계를 그래프로 표현하고 실행 피드백으로 코드와 계획을 갱신합니다.</td>
            <td><strong>단계 사이의 연결 유지</strong><p>라벨·분자 특징·모델 입력의 연결을 유지하며 실패한 작업을 수정하는지 비교합니다.</p></td>
          </tr>
          <tr>
            <th scope="row"><Reference href="https://proceedings.mlr.press/v267/trirat25a.html">AutoML-Agent</Reference><small>ICML 2025</small></th>
            <td>후속 검토</td>
            <td>검색을 활용한 다중 계획, 전문 에이전트 분업, 다단계 검증으로 전체 AutoML 과정을 구성합니다.</td>
            <td><strong>계획 탐색과 분업까지 확장할 때</strong><p>여러 계획과 역할의 효과가 함께 바뀝니다. 복구 구조 비교 후, 전체 파이프라인 자동화를 연구할 때 검토합니다.</p></td>
          </tr>
          <tr>
            <th scope="row"><Reference href="https://aclanthology.org/2026.acl-long.1039/">SPIO</Reference><small>ACL 2026 · 본회의</small></th>
            <td>후속 검토</td>
            <td>전처리·특징·모델·튜닝의 여러 전략을 탐색해 한 파이프라인을 선택하거나 상위 후보를 앙상블합니다.</td>
            <td><strong>학습 도달 후 예측 성능을 높일 때</strong><p>여러 파이프라인의 선택·앙상블이 ClinTox 예측 성능과 비용에 미치는 영향을 비교할 때 검토합니다.</p></td>
          </tr>
        </tbody>
      </table>
    </div>
    <aside className="today-selection-note" aria-label="공통 기준선과 선정 기준">
      <strong>공통 기준선은 OpenHands CodeAct</strong>
      <p>원 논문의 도구 실행·수정 루프와 새 하네스의 복구 구조를 비교합니다. 같은 Luna·분할·예산·채점기에서 오류 복구, 학습 도달, 최종 점수와 비용을 기록합니다.</p>
      <a className="source" href="#harness/original">기존 하네스의 실행 흐름 <ArrowRight size={14} aria-hidden="true" /></a>
    </aside>
    <div className="today-review-actions"><a className="index-primary" href="#today/plan">선정한 두 하네스 비교 <ArrowRight size={16} aria-hidden="true" /></a></div>
  </div>;
}
