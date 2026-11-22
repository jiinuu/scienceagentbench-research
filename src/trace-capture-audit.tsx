import { ArrowUpRight, Check, CircleAlert } from "lucide-react";
import { type Run } from "./trace-dashboard-data";

export function CaptureAudit({ run, open }: { run: Run; open: (id: string) => void }) {
  const audit = run.captureAudit;
  if (!audit) return null;
  const evidence = audit.evidence;
  const rows = [
    { title: "요청 · 응답", value: `${audit.requests}회 · ${audit.responses}회`,
      note: `전송 JSON ${audit.wireBodies}건과 본문을 대조했습니다.`, target: evidence.request },
    { title: "Responses Logs", value: `${audit.storedResponses}/${audit.responses} 저장 확인`,
      note: "같은 응답 ID를 재조회해 store=true를 확인했습니다.", target: evidence.response },
    { title: "공식 추론 요약", value: audit.summaryFragments ? `${audit.summaryResponses}개 응답 · ${audit.summaryFragments}개 요약` : "반환 없음",
      note: audit.summaryFragments ? "수신한 요약 수가 저장 응답과 일치합니다." : "요약을 요청했지만 API가 본문을 반환하지 않았습니다. 재조회에서도 동일합니다.", target: evidence.response },
    { title: "Python 입출력", value: `${audit.pythonBodies}/${audit.pythonExecutions}구간 확인`,
      note: "실제 코드 · stdout · stderr를 실행 ID로 연결했습니다.", target: evidence.python },
    { title: "스트리밍", value: `${audit.sseEvents.toLocaleString("ko-KR")}개 이벤트`,
      note: audit.streamsVerified ? "종료 이벤트 확인 · 순번 누락과 중복 0개" : "수신 순번을 확인해야 합니다.", target: evidence.stream },
    { title: "Python 오류 복구", value: audit.pythonFailures ? `오류 ${audit.pythonFailures} · 복구 ${audit.pythonRepairs}` : "이번 실행에서 미발생",
      note: run.condition.harness === "baseline" ? "Baseline은 오류를 기록하고 종료하며 자동 수정 단계가 없습니다." : "Python 오류가 발생하지 않아 이 분기의 실제 동작은 이번 실행에서 검증하지 않았습니다.", target: evidence.python },
    { title: "하네스 제어 피드백", value: audit.controllerFeedback ? `${audit.controllerFeedback}건 · 후속 요청에 ${audit.controllerRequests}회 전달` : "미발생",
      note: audit.controllerFeedback ? "빈 코드 응답에 대한 진단을 전달한 뒤 코드 생성·실행으로 이어졌습니다." : "전달할 제어 오류가 없었습니다.", target: evidence.controller },
  ];
  return <section className="capture-audit analysis-pane scroller" aria-labelledby="capture-title">
    <div className="capture-heading"><h2 id="capture-title">실제 실행의 기록 검증</h2>
      <span className={audit.verified ? "capture-ok" : "capture-pending"}>{audit.verified ? <Check size={15}/> : <CircleAlert size={15}/>}
        {audit.verified ? "누락 0 · 검증 통과" : "확인 필요"}</span></div>
    <p className="capture-result">작업 결과 <strong>{run.valid ? "유효 제출 성공" : "Python 실행 실패"}</strong>
      {audit.auc !== null && <span>Macro ROC-AUC <strong>{audit.auc.toFixed(4)}</strong></span>}</p>
    <table className="capture-table"><caption className="sr-only">기록 유형별 수집 결과와 원본 이벤트</caption>
      <thead><tr><th>기록</th><th>확인한 내용</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.title}><th scope="row">{row.title}</th><td>
        {row.target ? <button type="button" className="evidence-link" onClick={() => open(row.target!)} aria-label={row.title + " 원본 로그 열기"}>
          {row.value}<ArrowUpRight size={13}/></button> : <strong>{row.value}</strong>}
        <small>{row.note}</small>
      </td></tr>)}</tbody></table>
    <p className="capture-note">{audit.note}</p>
    {audit.preflightFailures > 0 && <p className="capture-note">모델 호출 전 준비 실패 {audit.preflightFailures}건은 별도로 보존했습니다. 실제 모델 호출은 {audit.requests}회입니다.</p>}
    <small className="capture-stamp">확인 {new Date(audit.checkedAt).toLocaleString("ko-KR")} · 한 조건을 각 1회 실행한 관측입니다.</small>
  </section>;
}
