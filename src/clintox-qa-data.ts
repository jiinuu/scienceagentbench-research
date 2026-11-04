export const harnessNames = { direct: 'Direct Prompting', debug: 'Self-Debug', agent: 'OpenHands CodeAct' } as const;
export type HarnessId = keyof typeof harnessNames;
export type QAEvent = {
  cursor: number; sequence: number; eventId: string; at: number; harness: HarnessId | 'batch'; kind: string;
  title: string; spanId: string; parentSpanId: string; causeEventId?: string; ok?: boolean;
  phase?: string; duration_ms?: number; input?: Record<string, unknown>; output?: Record<string, unknown>;
};
export type QAReport = { schema: 'clintox-qa-v1'; id: string; mode: 'live' | 'test'; events: QAEvent[]; cursor: number; running: boolean };
export const ids = Object.keys(harnessNames) as HarnessId[];
export const phaseNames = ['입력', 'Luna', '실행·수정', '제출', '채점'];
export function phaseFor(event: QAEvent) {
  if (event.kind === 'score' || event.phase === 'evaluation') return 4;
  if (event.kind === 'submission' || event.kind === 'finish') return 3;
  if (event.kind.startsWith('model_')) return 1;
  if (['start', 'manifest', 'created'].includes(event.kind)) return 0;
  return 2;
}
export function metric(event?: QAEvent, name = 'macro_f1') {
  const metrics = event?.output?.metrics;
  if (!metrics || typeof metrics !== 'object') return null;
  const number = (metrics as Record<string, unknown>)[name];
  return typeof number === 'number' && Number.isFinite(number) ? number : null;
}
export function readReport(value: unknown): QAReport {
  if (!value || typeof value !== 'object') throw new Error('ClinTox QA 결과 파일이 아닙니다.');
  const r = value as QAReport;
  if (r.schema !== 'clintox-qa-v1' || typeof r.id !== 'string' || !/^[a-f0-9-]{36}$/.test(r.id) ||
    !['live', 'test'].includes(r.mode) || !Array.isArray(r.events) || r.events.length > 3000 || !Number.isSafeInteger(r.cursor))
    throw new Error('지원하는 결과 형식이 아닙니다.');
  let previous = 0;
  const seen = new Set<string>();
  for (const e of r.events) {
    if (!e || !Number.isSafeInteger(e.cursor) || e.cursor <= previous || typeof e.eventId !== 'string' || seen.has(e.eventId) ||
      ![...ids, 'batch'].includes(e.harness) || typeof e.kind !== 'string' || typeof e.title !== 'string' ||
      typeof e.spanId !== 'string' || typeof e.parentSpanId !== 'string' || typeof e.at !== 'number' ||
      (e.input != null && (typeof e.input !== 'object' || Array.isArray(e.input))) ||
      (e.output != null && (typeof e.output !== 'object' || Array.isArray(e.output)))) throw new Error('이벤트 순서 또는 형식이 올바르지 않습니다.');
    previous = e.cursor; seen.add(e.eventId);
  }
  if(r.cursor < previous) throw new Error('결과 커서가 올바르지 않습니다.');
  return r;
}
