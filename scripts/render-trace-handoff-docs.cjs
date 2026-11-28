const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const dir = path.join(root, 'public/trace-connections');
const context = {window: {}};
vm.runInNewContext(fs.readFileSync(path.join(dir, 'handoff-data.js'), 'utf8'), context);
vm.runInNewContext(fs.readFileSync(path.join(dir, 'latest-data.js'), 'utf8'), context);
vm.runInNewContext(fs.readFileSync(path.join(dir, 'tool-scope-data.js'), 'utf8'), context);
const data = context.window.traceHandoff;
const toolScope = context.window.traceToolScope;
const inventory = JSON.parse(fs.readFileSync(path.join(dir, 'trace-inventory.json'), 'utf8'));
if (inventory.version !== data.version) throw new Error('Run the handoff verification for this version first.');
const site = 'https://scienceagentbench-research.vercel.app/trace-connections/';
const byId = new Map(inventory.records.map(r => [r.id, r]));
const mdLink = (label, hash) => `[${label}](${site}${hash})`;
const table = (heads, rows) => [heads, heads.map(() => '---'), ...rows].map(r => '| ' + r.join(' | ') + ' |').join('\n');
const list = [];
list.push('# 실행 트레이스 — 로그·역할별 활용·확장안', '',
  '2026년 11월 28일 실제 재검증 · Luna low · standard · Level 3 · 각 1회. 이전 기록은 별도 보존합니다.', '',
  '**목표는 같은 실행에서 문제 위치를 빠르게 찾고, 각 담당자가 자신의 산출물을 만들 수 있는 근거를 공유하는 것입니다.** 기존 도구·연구 기반 로그를 먼저 정리하고, 그 위에 구현한 연결·검사와 후속 관측 후보를 분리합니다.', '',
  `${mdLink('전체 연결도', '#methods')} · ${mdLink('역할별 활용', '#roles/trace')} · ${mdLink('검증 상태', '#checks/stability')} · ${mdLink('우리 설계', '#ideas/current')}`, '',
  '## 최신 실제 검증과 대표 하네스', '',
  '**Baseline 1호출·DatawiseAgent 6호출을 실제 실행했습니다.** 두 실행 모두 유효 제출을 만들었습니다. 저장 응답 7/7·Python 입출력 6/6·SSE 4,458건을 대조했습니다. Python 오류·제어 진단은 0건이므로 오류 복구 분기는 미발생입니다.', '',
  table(['이번 실제 검증', 'Baseline', 'DatawiseAgent'], [['AUC / Macro-F1','0.8996 / 0.6306','0.8999 / 0.6806'],['공식 요약 반환 응답','1/1','4/6 · 2건은 API 미반환'],['Python 입출력','1/1','5/5']]), '',
  'Relay 19구간·Phoenix 19/19·SDK 2트레이스 ACK·Weave 15/15·Docent 정제 38메시지 재조회를 확인했습니다. Phoenix·Docent·로컬 비공개 입출력 서버는 11.28 확인 시점에 HTTP 200이었습니다. SDK·Weave hosted UI와 Docent 자동 판정은 미검증입니다. native OpenAI tool call 0건과 하네스 Python 실행 6구간을 구분합니다.', '',
  '상단에는 DatawiseAgent·mini-SWE-agent v2·OpenHands SDK v1·Baseline을 같은 6개 관측 경계로 표현했습니다. 선택하면 대응 로그가 강조됩니다. 외부 두 하네스는 문헌 구조 대응이며 실행·수집 완료가 아닙니다.', '',
  '- **mini-SWE-agent:** SWE-bench 공식 bash-only 공통 하네스. query → action 실행 → 관측을 이력에 추가 → 반복·제출. [공식 평가 방식](https://www.swebench.com/verified.html) · [제어 흐름·trajectory](https://mini-swe-agent.com/latest/advanced/control_flow/)',
  '- **OpenHands SDK:** SWE-bench·GAIA 등 공식 평가 구현과 Action/Observation·ConversationState·EventStore 구조가 공개됨. [공식 벤치마크](https://github.com/OpenHands/benchmarks) · [SDK 논문 §4·§5.4](https://arxiv.org/html/2511.03690v2)', '',
  `[최신 검증 수치](${site}latest-verification.json) · ${mdLink('새 실행 대시보드', '#checks/latest')}`, '',
  '## 도구 지원과 실제 수집 · 원본 재사용', '',
  `${mdLink('지원·실제 수집 비교', '#scope/tools')} → ${mdLink('겹치는 원본', '#scope/overlap')} → ${mdLink('추가 계측·검증', '#scope/limits')}`, '',
  '지원 기능은 공식 문서의 연동 조건에 따른 범위이고, 실측은 11.28 두 실행에서 확인한 기록입니다. SDK는 custom span 메타데이터 ACK, Relay는 완료 관측 투영이며, LangSmith·Langfuse는 미연동입니다. 이 화면은 현재 수집기 생존 상태를 재검증하지 않습니다.', '',
  table(['도구', '우리 연결 방식', '실제 확인 범위'], toolScope.tools.map(t => [t.name, t.kind, t.actual])), '',
  table(['원본 단위', '연결 키', '중복 집계 경계'], toolScope.families.map(f => [f.amount.toLocaleString() + ' ' + f.unit, f.key, f.meaning])), '',
  table(['추가 확인', '현재 상태', '다음 행동'], toolScope.gaps.map(g => [g.label, g.status, g.action])), '',
  '## 1. 기존 기반으로 확보하는 로그', '',
  '**원본 분류 19종·재사용 참조 3종입니다.** 분류 수는 서로 독립인 센서 수가 아니며 모든 실행에서 전부 발생하는 것도 아닙니다. 요약 미반환·도구 미호출·오류 미발생과 수집 누락을 구분합니다.', '',
  table(['로그 묶음', '확보 경로', '확인할 정보', '역할별 활용'], data.families.map(f => [f.ids.map(id => mdLink(byId.get(id).label, '#methods/' + id)).join(' · '), f.tools, f.question, f.use])), '',
  '재사용 참조: ' + inventory.records.filter(r => r.state === 'reference').map(r => mdLink(r.label, '#methods/' + r.id)).join(' · ') + '.', '',
  '원본 → 저장·조회 경로: Responses·하네스·Python worker·평가기의 기록을 SDK·Relay·OTel/Phoenix·Weave·Docent에 대응합니다. 같은 이벤트가 여러 저장소에 있어도 호출·토큰·비용은 고유 호출별로 한 번만 셉니다.', '',
  '## 2. 이 정보로 각 역할이 할 수 있는 일', '',
  'SoT 12 v0.2의 팀 검토안을 참고한 기능별 활용 예시입니다. 실제 담당 배정과 확정 범위는 팀 합의에 따릅니다.', '',
  table(['역할', '할 일', '전달할 산출물', '이익'], data.roles.map(r => [mdLink(r.label, '#roles/' + r.id), r.action, r.deliverable, r.benefit])), '',
  '실행·시도·호출·평가를 구분하고 최종 정답·숨은 평가를 모델 피드백과 분리합니다. 오류가 첨부됐다는 관측과 실제 진단 활용·수정의 인과 효과는 다른 주장입니다.', '',
  '## 3. 이전 저장 근거와 안정성', '',
  table(['경로', '마지막 확인', '남은 확인'], [
    ['OpenAI Responses·Logs', '11.22 두 실행 · 저장 응답 10/10, 공식 요약 Baseline 0·DatawiseAgent 9', '미반환 요약을 복원하지 않음'],
    ['OpenAI Agents SDK', '메타데이터 2트레이스 수신', 'hosted UI 표시 별도 미검증'],
    ['NVIDIA NeMo Relay / OTel → Phoenix', '실제 기록 투영 23구간 / 저장 스팬 23/23', '현재 가동 상태·새 실행의 종단 수집 별도 확인'],
    ['W&B Weave', '세 저장실행 38/38스팬·부모 관계·입출력 토큰 대조', '자동 금액·hosted UI 미검증'],
    ['로컬 Docent · HAL 참고', '세 저장실행 104 정제 메시지·원본 대응 재조회', 'rubric 자동 판정·사람 검토 미실행'],
  ]), '',
  '11.22 두 실행은 모델 10호출·Python 입출력 8구간·SSE 5,002건을 대조한 사례입니다. Weave·Docent에는 11.19의 기존 Python 오류 복구 사례도 포함했습니다. 이 수치는 전체 배치나 미래 실행의 수집 완전성을 뜻하지 않습니다.', '',
  '**11.28 배포 검증은 화면·링크·분류·누락 표시의 검증입니다.** 수집기의 실시간 생존 상태를 확인한 것으로 표시하지 않습니다. 검증 영수증이 없거나 버전이 다르면 완료 표시를 하지 않습니다.', '',
  `[배포 검증 영수증](${site}release-verification.json) · [원본 수집 검증 영수증](${site}hal-verification.json) · [버전별 로그 목록](${site}trace-inventory.json)`, '',
  '## 4. 우리가 구현한 연결·검사', '',
  table(['우리 구성', '기존 기반', '연결·활용', '상태'], data.current.map(i => [i.title, i.basis, i.ours + ' ' + i.value, i.state])), '',
  '기존 기법을 응용한 구현입니다. 다른 제품에 없는 기능이나 논문적 독창성을 입증한 주장은 아닙니다.', '',
  '## 5. 우리 아이디어로 다음에 확보할 방법', '',
  '**아래 3항목은 미구현 제안입니다.** 기존 수집 기반을 먼저 공유하고 각 후보의 최소 계측·검증 조건을 정합니다.', '',
  table(['후보', '새로 확보할 정보·주석', '해결할 질문', '확보·검증 조건'], data.next.map(i => [i.title + ' (' + i.source + ')', i.ours, i.value, i.gate])), '',
  '새 변수·접근 이벤트는 추가 원본이고, 원인 주석·관계 추정은 파생 기록입니다. 관측값을 모델에게 다시 제공하는 것은 별도의 하네스 변경입니다. 내부 비공개 CoT·provider 내부 단계별 시간·과거 미수집 값은 이 범위에 포함하지 않습니다.', '',
  '## 근거', '',
  '- [SoT 12 · 역할·인수인계 기준](https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/issues/40) · [SoT 10 · 실행·비용·실패 기준](https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/issues/38)',
  '- [OpenAI Agents SDK Tracing](https://openai.github.io/openai-agents-python/tracing/) · [NVIDIA NeMo Relay](https://docs.nvidia.com/nemo/relay/latest/about-nemo-relay/overview) · [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/)',
  '- [HAL](https://arxiv.org/html/2510.11977) · [TRAIL](https://arxiv.org/html/2505.08638v3) · [AgentRx](https://aclanthology.org/2026.findings-emnlp.598/)',
  ...data.next.map(i => '- ' + `[${i.link[0]}](${i.link[1]})`), '',
  '[11.22 기존 범위 문서](./trace-summary-20261122.md) · [논문별 방법·우리 적용 구분](' + site + '#literature)', '');
const summary = path.join(dir, 'trace-summary.md');
const archive = path.join(dir, 'trace-summary-20261122.md');
if (!fs.existsSync(archive)) fs.copyFileSync(summary, archive);
fs.writeFileSync(summary, list.join('\n'));
console.log(JSON.stringify({version: data.version, families: data.families.length, roles: data.roles.length, originalRecords: inventory.records.filter(r => r.state === 'saved').length}));
