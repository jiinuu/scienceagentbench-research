import type { ReactNode } from "react";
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

export function TodayExperiment() {
  return <div className="today-experiment">
    <header className="today-heading">
      <div className="today-context">
        <span>오늘 실험</span>
        <span>GPT-6 Luna · ClinTox · 실행 예정</span>
      </div>
      <h1 data-chapter-heading tabIndex={-1}>전처리 실패, 학습까지 복구하기</h1>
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
      <div className="today-table-wrap">
        <table className="today-table">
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
    </section>

    <footer className="today-footer">
      <details className="today-details">
        <summary><ChevronDown size={16} aria-hidden="true" /> 선택 근거와 실험 조건</summary>
        <dl>
          <div>
            <dt>DatawiseAgent를 먼저 보는 이유</dt>
            <dd>실패 감지 후 오류 수정과 결과 정리를 거쳐 작업을 이어가는 구조가 실제 라벨 전처리 실패와 직접 연결됩니다. 논문 Table 5에서 GPT-4o mini의 DSBench 모델링 과제 성공률은 전체 시스템 98.64%, 코드 복구 모듈 제거 시 87.84%였습니다. Luna × ClinTox의 효과는 이번 실험에서 검증합니다.</dd>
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
            <dt>공통 조건과 기록 지표</dt>
            <dd>같은 Luna 모델·추론 설정, ClinTox L2b 과제, 데이터 분할과 채점기를 사용합니다. 토큰·실행 시간·재시도 예산을 맞추고, 오류 탐지 단계, 복구 여부, 학습 도달 여부, 최종 채점 결과와 CT_TOX의 F1·AP를 기록합니다. Luna 연결과 채점용 산출물 저장은 각 공개 구현에 맞춰 준비합니다.</dd>
          </div>
        </dl>
      </details>
      <a className="index-primary today-runbook" href="#harness/runbook">실행 절차 보기 <ArrowRight size={16} aria-hidden="true" /></a>
    </footer>
  </div>;
}
