export type MessageValue = string | number | boolean | null | MessageValue[] | { [key: string]: MessageValue };

export const fieldLabels: Record<string, string> = {
  input: "태스크와 입출력 조건", runtime_instruction: "실행 지침", execution_contract: "실행 규약",
  visible_task_card: "모델에 제공한 태스크 카드", stage: "현재 단계", current_goal: "이번 호출의 목표",
  accepted_cells: "이전에 성공한 셀", recent_diagnostic: "모델에 전달한 오류 피드백", failed_cell: "실패한 셀 코드",
  remaining_calls: "남은 호출 수", goal_history: "이전 목표와 분기", goal: "다음 목표", markdown: "모델의 설명",
  code: "생성 코드", signal: "다음 행동", stdout: "표준 출력", stderr: "오류 출력", branch: "분기",
  checkpoint: "체크포인트", submission_type: "제출 유형", response_format: "응답 형식", entrypoint: "실행 진입점",
  output_artifact: "최종 결과 파일", task_card_version: "태스크 카드 버전", instance_id: "인스턴스 ID",
  task_id: "태스크 ID", task_name: "태스크 이름", domain: "분야", task_type: "태스크 유형", ml_task_type: "모델링 유형",
  input_level: "입력 레벨", input_level_name: "입력 레벨 이름", visible_fields: "제공된 필드", input_files: "입력 파일",
  output_requirements: "출력 조건", task_instruction: "해결할 문제", target_column_descriptions: "예측 대상 설명",
  domain_knowledge: "도메인 지식", role: "메시지 역할", content: "메시지 내용", type: "항목 유형",
  arguments: "도구에 전달한 인자", name: "이름", call_id: "도구 호출 ID", output: "반환한 결과", text: "본문",
  instructions: "API 지시문", system: "시스템 메시지", status: "응답 상태", tools: "등록된 도구",
};
const values: Record<string, Record<string, string>> = {
  stage: { plan: "계획", execute: "실행", debug: "오류 수정", filter: "코드 정리", final: "최종 실행" },
  signal: { advance: "다음 단계로 이동", continue: "현재 단계 계속", end_step: "현재 단계 종료", finish: "작업 종료", repaired: "수정 완료" },
  role: { system: "시스템", developer: "개발자 지침", user: "사용자", assistant: "모델", tool: "도구" },
};
export function valueLabel(key: string, value: MessageValue) {
  if (value === null) return "없음";
  if (value === "") return "없음";
  if (typeof value === "boolean") return value ? "예" : "아니요";
  return values[key]?.[String(value)] ?? String(value);
}
export function decodeMessage(text: string): { structured: boolean; value: MessageValue } {
  const trimmed = text.trim();
  const source = /^```(?:json)?\s*\n([\s\S]*?)\n```$/i.exec(trimmed)?.[1] ?? trimmed;
  try {
    let value = JSON.parse(source) as MessageValue;
    if (typeof value === "string" && /^[\[{]/.test(value.trim())) {
      try { value = JSON.parse(value) as MessageValue; } catch { /* Preserve the original string. */ }
    }
    const structured = typeof value === "object" && value !== null;
    return { structured, value: structured ? value : text };
  } catch {
    return { structured: false, value: text };
  }
}
export function isCode(key: string) { return ["code", "failed_cell", "stdout", "stderr", "recent_diagnostic"].includes(key); }
export function isCompact(key: string, value: MessageValue) {
  return value === null || typeof value !== "object" && !isCode(key) &&
    !(typeof value === "string" && decodeMessage(value).structured) &&
    (typeof value !== "string" || value.length <= 140 && !value.includes("\n")) &&
    !["goal", "current_goal", "markdown", "runtime_instruction", "task_instruction", "text", "content"].includes(key);
}
