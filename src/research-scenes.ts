export const scenes = [
  {
    id: "errors", number: "01", tag: "PAPER EVIDENCE", title: "분야별 오류 분석",
    description: "네 분야에서 에이전트가 어느 작업에 가장 자주 실패했는지 비교합니다.",
    signal: "4개 분야 · Figures 3–4",
    chapters: [["rates", "오류율 비교"], ["rubric", "실패 원인과 근거"]],
  },
  {
    id: "harness", number: "02", tag: "EXPERIMENT LAB", title: "논문 하네스와 실험",
    description: "논문의 세 하네스를 비교하고 GPT-6 Luna로 ClinTox를 실행할 절차를 확인합니다.",
    signal: "3개 하네스 · 실험 절차",
    chapters: [["original", "하네스 비교"], ["runbook", "Luna × ClinTox"], ["replay", "실험 후 분석"]],
  },
  {
    id: "options", number: "03", tag: "BASELINE LIBRARY", title: "하네스 도입 후보",
    description: "대표 하네스와 ACL 2026 사례를 비교해 이번 실험에 넣을 기준선을 고릅니다.",
    signal: "대표 후보 4종 · ACL 2026",
    chapters: [["candidates", "대표 후보"], ["acl", "ACL 2026"], ["review", "선택 기준"]],
  },
  {
    id: "map", number: "04", tag: "RESEARCH LINEAGE", title: "논문이 나온 흐름",
    description: "ScienceAgentBench가 어떤 연구에서 출발했고, 이후 평가 질문이 어떻게 달라졌는지 살펴봅니다.",
    signal: "선행연구 지도 · 후속 연구 6편",
    chapters: [["timeline", "선행 연구 지도"], ["followups", "후속 연구 지도"], ["abstract", "초록 읽기"], ["disciplines", "4개 분야의 출처"], ["notes", "질문과 메모"]],
  },
  {
    id: "hypothesis", number: "05", tag: "HARNESS HYPOTHESIS", title: "하네스 가설",
    description: "목표 합의부터 오류 진단과 재계획까지, 같은 과제에서 가설을 검증할 방법을 살펴봅니다.",
    signal: "ClinTox 흐름 재생 · 검증 설계",
    chapters: [["workflow", "가설 흐름"], ["evaluation", "검증 설계"]],
  },
  {
    id: "today", number: "06", tag: "TODAY’S EXPERIMENT", title: "오늘 실험",
    description: "GPT-6 Luna로 ClinTox 전처리에서 학습으로 넘어가는 구간을 검증합니다.",
    signal: "ClinTox · 하네스 2종",
    chapters: [["plan", "실험 설계"]],
  },
] as const;

export type Scene = (typeof scenes)[number];

export function readScene(hash: string) {
  const [id, chapterId, ...segments] = hash.slice(1).split("/");
  const scene = scenes.find(item => item.id === id);
  if (!scene) return null;

  const chapter = scene.chapters.find(([key]) => key === chapterId) ?? scene.chapters[0];
  return { scene, chapter, detail: segments.join("/") };
}

export function sceneHref(scene: Scene, chapter: string = scene.chapters[0][0]) {
  return "#" + scene.id + "/" + chapter;
}
