import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, BookOpen, Braces, ChevronDown, CircleAlert, ClipboardCheck, FileCode2, ScanLine, ShieldCheck, TestTube2 } from "lucide-react";
import { paper } from "./research-data";
import "./research-today.css";

const runLog = "https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/blob/main/docs/run-logs/g56-20260720T074809Z/failures/README.md";

function Reference({ href, children }: { href: string; children: ReactNode }) {
  return <a className="source" href={href} target="_blank" rel="noreferrer">
    {children}<ArrowUpRight size={13} aria-hidden="true" />
  </a>;
}

export function TodayExperiment() {
  return <div className="today-experiment">
    <section className="today-evidence" aria-label="실험 배경">
      <article>
        <span className="today-label"><BookOpen size={16} aria-hidden="true" /> ScienceAgentBench · 계산화학</span>
        <h3>데이터 처리와 모델 개발에 오류가 집중됐다</h3>
        <p>계산화학 분야에서 모델 개발은 약 35%, 데이터 처리는 약 26%였습니다. Figure 3의 분야 집계이며, Claude 3.5 Sonnet에 Self-Debug와 전문가 지식을 적용한 조건입니다.</p>
        <Reference href={paper + "#S4.SS1"}>논문 §4.1 · Figure 3</Reference>
      </article>
      <article>
        <span className="today-label"><CircleAlert size={16} aria-hidden="true" /> 팀 실행 기록 · ClinTox</span>
        <h3>학습 전 라벨 전처리에서 3건 중단</h3>
        <p>48개 조건의 첫 시도에서 난 실패 3건 모두 이 단계에서 발생했습니다. 읽기 전용 배열에 라벨 값을 쓰려다 중단됐습니다.</p>
        <Reference href={runLog}>실행 기록 · 레포 권한 필요</Reference>
      </article>
    </section>
    <section className="today-comparison" aria-labelledby="today-comparison-heading">
      <header className="today-comparison-header">
        <h3 id="today-comparison-heading">오늘 비교할 두 하네스</h3>
        <span className="today-status">GPT-6 Luna · ClinTox · 실행 예정</span>
      </header>
      <div className="today-harnesses">
        <article className="today-harness">
          <div className="today-harness-title">
            <span className="today-harness-icon"><ShieldCheck size={20} aria-hidden="true" /></span>
            <div><span className="today-label">01 · 학습 진입 전</span><h4>학습 전 검증</h4></div>
          </div>
          <ol className="today-flow" aria-label="학습 전 검증 실행 순서">
            <li><Braces aria-hidden="true" />표본 준비<ArrowRight className="today-arrow" aria-hidden="true" /></li>
            <li><ClipboardCheck aria-hidden="true" />입력 검사<ArrowRight className="today-arrow" aria-hidden="true" /></li>
            <li><TestTube2 aria-hidden="true" />학습 시작</li>
          </ol>
          <p>SciAgentArena의 단계별 검증을 적용합니다. 소량 표본으로 라벨 변환과 SMILES 기반 ECFP 특징을 검사합니다. 검사를 통과하면 전체 학습을 시작합니다.</p>
          <div className="today-references">
            <Reference href="https://arxiv.org/html/2606.12736v1#S2.SS1">SciAgentArena §2.1</Reference>
            <Reference href={paper + "#A7"}>ClinTox 채점 기준 · Listing G.2</Reference>
          </div>
        </article>
        <article className="today-harness">
          <div className="today-harness-title">
            <span className="today-harness-icon"><ScanLine size={20} aria-hidden="true" /></span>
            <div><span className="today-label">02 · 오류 발생 후</span><h4>실패 위치 기반 부분 재계획</h4></div>
          </div>
          <ol className="today-flow" aria-label="부분 재계획 실행 순서">
            <li><CircleAlert aria-hidden="true" />실패 포착<ArrowRight className="today-arrow" aria-hidden="true" /></li>
            <li><FileCode2 aria-hidden="true" />부분 수정<ArrowRight className="today-arrow" aria-hidden="true" /></li>
            <li><ClipboardCheck aria-hidden="true" />재검증</li>
          </ol>
          <p>LLM-Modulo의 외부 검증과 ParaRecover의 오류 위치 진단을 적용합니다. 첫 실패의 단계·코드 위치·오류를 Luna에 돌려주고, 해당 단계만 한 번 수정해 같은 검사로 확인합니다.</p>
          <div className="today-references">
            <Reference href="https://proceedings.mlr.press/v235/kambhampati24a.html">LLM-Modulo</Reference>
            <Reference href="https://aclanthology.org/2026.emnlp-main.975/">ParaRecover</Reference>
          </div>
        </article>
      </div>
    </section>
    <details className="today-details">
      <summary><ChevronDown size={16} aria-hidden="true" /> 비교 조건과 기록 지표</summary>
      <p>동일한 Luna 모델과 ClinTox L2b 과제, 데이터 분할, 채점기를 사용합니다. 학습 전 오류 탐지 여부, 부분 수정 1회 후 복구 여부, 최종 채점 결과와 CT_TOX의 F1·AP를 기록합니다.</p>
      <a className="source" href="#harness/runbook">Luna × ClinTox 실행 절차 <ArrowRight size={14} aria-hidden="true" /></a>
    </details>
  </div>;
}