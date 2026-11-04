import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { paper } from "./research-data";
import "./research-today.css";

const runLog = "https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/blob/main/docs/run-logs/g56-20260720T074809Z/failures/README.md";

function Reference({ href, children }: { href: string; children: ReactNode }) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">
    {children}<ArrowUpRight size={13} aria-hidden="true" />
  </a>;
}

function Flow({ steps }: { steps: readonly [string, string, string] }) {
  return <ol className="today-flow" role="list" aria-label="실행 순서">
    {steps.map((step, index) => <li key={step}>
      {index > 0 && <ArrowRight size={14} aria-hidden="true" />}{step}
    </li>)}
  </ol>;
}

export function TodayExperiment() {
  return <div className="today-experiment">
    <header className="today-heading">
      <div className="today-context">
        <span>오늘 실험</span>
        <span>GPT-6 Luna · ClinTox · 실행 예정</span>
      </div>
      <h1 data-chapter-heading tabIndex={-1}>전처리 오류를 언제 잡을까?</h1>
    </header>

    <section className="today-evidence today-columns" aria-label="실험 배경">
      <article>
        <p className="today-source-label">ScienceAgentBench · 계산화학</p>
        <h2>모델 개발 약 35% · 데이터 처리 약 26%</h2>
        <p>계산화학 과제에서 이 두 단계의 오류율이 가장 높았습니다.</p>
      </article>
      <article>
        <p className="today-source-label">팀 실행 기록 · ClinTox</p>
        <h2>학습 전 라벨 전처리에서 3건 중단</h2>
        <p>48개 조건의 첫 시도에서 난 실패가 모두 이 단계에 집중됐습니다.</p>
      </article>
    </section>

    <section className="today-comparison" aria-labelledby="today-comparison-heading">
      <h2 id="today-comparison-heading">오늘 비교할 두 하네스</h2>
      <div className="today-columns">
        <article>
          <h3>학습 전 검증</h3>
          <Flow steps={["표본 준비", "라벨·분자 특징 검사", "학습 시작"]} />
          <p>소량 표본의 라벨 변환과 분자 특징(ECFP)을 검사합니다. 검사를 통과하면 전체 학습을 시작합니다.</p>
        </article>
        <article>
          <h3>실패 후 부분 재계획</h3>
          <Flow steps={["오류 위치 확인", "Luna가 부분 수정", "같은 검사 재실행"]} />
          <p>첫 오류의 단계와 코드 위치를 Luna에 전달하고, 해당 단계만 한 번 수정한 뒤 다시 확인합니다.</p>
        </article>
      </div>
    </section>

    <footer className="today-footer">
      <details className="today-details">
        <summary><ChevronDown size={16} aria-hidden="true" /> 근거 문헌과 비교 조건</summary>
        <dl>
          <div>
            <dt>오류율과 실행 기록</dt>
            <dd>논문 수치는 Claude 3.5 Sonnet에 Self-Debug와 전문가 지식을 적용한 계산화학 분야 집계입니다. 팀 실행에서는 읽기 전용 배열에 라벨 값을 쓰는 중 오류가 났습니다.</dd>
            <dd className="today-references">
              <Reference href={paper + "#S4.SS1"}>논문 Figure 3</Reference>
              <Reference href={runLog}>팀 실행 기록 · 레포 권한 필요</Reference>
            </dd>
          </div>
          <div>
            <dt>두 하네스의 출처</dt>
            <dd>학습 전 검증은 SciAgentArena의 단계별 검증과 ClinTox 채점 기준을, 부분 재계획은 LLM-Modulo의 외부 검증과 ParaRecover의 오류 위치 진단을 적용합니다.</dd>
            <dd className="today-references">
              <Reference href="https://arxiv.org/html/2606.12736v1#S2.SS1">SciAgentArena §2.1</Reference>
              <Reference href={paper + "#A7"}>ClinTox 채점 기준 · Listing G.2</Reference>
              <Reference href="https://proceedings.mlr.press/v235/kambhampati24a.html">LLM-Modulo</Reference>
              <Reference href="https://aclanthology.org/2026.emnlp-main.975/">ParaRecover</Reference>
            </dd>
          </div>
          <div>
            <dt>공통 조건과 기록 지표</dt>
            <dd>동일한 Luna 모델과 ClinTox L2b 과제, 데이터 분할, 채점기를 사용합니다. 학습 전 오류 탐지, 부분 수정 1회 후 복구, 최종 채점 결과와 CT_TOX의 F1·AP를 기록합니다.</dd>
          </div>
        </dl>
      </details>
      <a className="index-primary today-runbook" href="#harness/runbook">실행 절차 보기 <ArrowRight size={16} aria-hidden="true" /></a>
    </footer>
  </div>;
}
