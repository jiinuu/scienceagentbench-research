# 실행 트레이스 — 로그·역할별 활용·확장안

2026년 11월 28일 실제 재검증 · Luna low · standard · Level 3 · 각 1회. 이전 기록은 별도 보존합니다.

**목표는 같은 실행에서 문제 위치를 빠르게 찾고, 각 담당자가 자신의 산출물을 만들 수 있는 근거를 공유하는 것입니다.** 기존 도구·연구 기반 로그를 먼저 정리하고, 그 위에 구현한 연결·검사와 후속 관측 후보를 분리합니다.

[전체 연결도](https://scienceagentbench-research.vercel.app/trace-connections/#methods) · [역할별 활용](https://scienceagentbench-research.vercel.app/trace-connections/#roles/trace) · [검증 상태](https://scienceagentbench-research.vercel.app/trace-connections/#checks/stability) · [우리 설계](https://scienceagentbench-research.vercel.app/trace-connections/#ideas/current)

## 최신 실제 검증과 대표 하네스

**Baseline 1호출·DatawiseAgent 6호출을 실제 실행했습니다.** 두 실행 모두 유효 제출을 만들었습니다. 저장 응답 7/7·Python 입출력 6/6·SSE 4,458건을 대조했습니다. Python 오류·제어 진단은 0건이므로 오류 복구 분기는 미발생입니다.

| 이번 실제 검증 | Baseline | DatawiseAgent |
| --- | --- | --- |
| AUC / Macro-F1 | 0.8996 / 0.6306 | 0.8999 / 0.6806 |
| 공식 요약 반환 응답 | 1/1 | 4/6 · 2건은 API 미반환 |
| Python 입출력 | 1/1 | 5/5 |

Relay 19구간·Phoenix 19/19·SDK 2트레이스 ACK·Weave 15/15·Docent 정제 38메시지 재조회를 확인했습니다. Phoenix·Docent·로컬 비공개 입출력 서버는 11.28 확인 시점에 HTTP 200이었습니다. SDK·Weave hosted UI와 Docent 자동 판정은 미검증입니다. native OpenAI tool call 0건과 하네스 Python 실행 6구간을 구분합니다.

상단에는 DatawiseAgent·mini-SWE-agent v2·OpenHands SDK v1·Baseline을 같은 6개 관측 경계로 표현했습니다. 선택하면 대응 로그가 강조됩니다. 외부 두 하네스는 문헌 구조 대응이며 실행·수집 완료가 아닙니다.

- **mini-SWE-agent:** SWE-bench 공식 bash-only 공통 하네스. query → action 실행 → 관측을 이력에 추가 → 반복·제출. [공식 평가 방식](https://www.swebench.com/verified.html) · [제어 흐름·trajectory](https://mini-swe-agent.com/latest/advanced/control_flow/)
- **OpenHands SDK:** SWE-bench·GAIA 등 공식 평가 구현과 Action/Observation·ConversationState·EventStore 구조가 공개됨. [공식 벤치마크](https://github.com/OpenHands/benchmarks) · [SDK 논문 §4·§5.4](https://arxiv.org/html/2511.03690v2)

[최신 검증 수치](https://scienceagentbench-research.vercel.app/trace-connections/latest-verification.json) · [새 실행 대시보드](https://scienceagentbench-research.vercel.app/trace-connections/#checks/latest)

## 1. 기존 기반으로 확보하는 로그

**원본 분류 19종·재사용 참조 3종입니다.** 분류 수는 서로 독립인 센서 수가 아니며 모든 실행에서 전부 발생하는 것도 아닙니다. 요약 미반환·도구 미호출·오류 미발생과 수집 누락을 구분합니다.

| 로그 묶음 | 확보 경로 | 확인할 정보 | 역할별 활용 |
| --- | --- | --- | --- |
| [실험 조건](https://scienceagentbench-research.vercel.app/trace-connections/#methods/trial-config) · [요청 입력](https://scienceagentbench-research.vercel.app/trace-connections/#methods/request-input) · [대기열·배정](https://scienceagentbench-research.vercel.app/trace-connections/#methods/queue-events) · [HTTP 전송 시도](https://scienceagentbench-research.vercel.app/trace-connections/#methods/transport-attempt) | 하네스 JSONL·HTTPX → Responses ID | 어떤 조건과 입력을 실제로 보냈나? | Runner·설계: 준비 실패와 전송 문제를 나누고 비교 조건을 고정합니다. |
| [최종 응답·사용량](https://scienceagentbench-research.vercel.app/trace-connections/#methods/model-response) · [스트림 수신 순서](https://scienceagentbench-research.vercel.app/trace-connections/#methods/stream-receipt) | Responses API·Logs + 클라이언트 SSE 계측 | 무엇이 반환됐고 어떤 순서로 도착했나? | 분석·비용: 응답 상태와 고유 호출 사용량을 검산합니다. 요약은 실제 반환 범위만 확인합니다. |
| [Python 실행 구간](https://scienceagentbench-research.vercel.app/trace-connections/#methods/python-execution) · [실행 진단·출력](https://scienceagentbench-research.vercel.app/trace-connections/#methods/execution-result) · [worker 가동·종료](https://scienceagentbench-research.vercel.app/trace-connections/#methods/worker-lifecycle) · [CPU·메모리·I/O](https://scienceagentbench-research.vercel.app/trace-connections/#methods/resource-sample) | Python worker·subprocess·psutil | 무엇을 실행했고 어디에서 어떻게 끝났나? | Runner·Trace: 실제 오류·종료·자원 표본으로 문제 위치를 좁힙니다. |
| [결과 첨부·제외](https://scienceagentbench-research.vercel.app/trace-connections/#methods/attachment) | 하네스 첨부 기록 + 실제 전송 입력 대조 | 어떤 결과가 다음 요청에 실렸나? | Trace: 로컬에만 남은 오류와 모델에 전달된 오류를 구분합니다. |
| [하네스 상태 전이](https://scienceagentbench-research.vercel.app/trace-connections/#methods/state-transition) · [코드 체크포인트](https://scienceagentbench-research.vercel.app/trace-connections/#methods/checkpoint) | 하네스 상태·코드 버전 journal | 어느 단계·코드 버전을 채택했나? | 설계: 실패 이후 진행 경로를 확인해 비교할 정책을 선정합니다. |
| [공개 출력 검사](https://scienceagentbench-research.vercel.app/trace-connections/#methods/public-validation) · [제출 파일·해시](https://scienceagentbench-research.vercel.app/trace-connections/#methods/submission) · [채점 결과](https://scienceagentbench-research.vercel.app/trace-connections/#methods/evaluation) · [실행 종료 사유](https://scienceagentbench-research.vercel.app/trace-connections/#methods/termination) · [파일 생성·변경](https://scienceagentbench-research.vercel.app/trace-connections/#methods/artifact-lineage) | 공개 검사기·하네스 산출물·별도 평가기 | 무엇을 제출했고 어떤 판정을 받았나? | 평가·공개: 실행·제출·과제 성공을 나눠 보고합니다. |
| [전 구간 · 수집기 상태](https://scienceagentbench-research.vercel.app/trace-connections/#methods/collector-health) | 로컬 heartbeat·Relay·OTLP 영수증·재조회 | 무엇의 수신·저장을 어느 시점에 확인했나? | 운영: 기록 누락과 과제 실패를 구분합니다. 현재 가동 상태는 별도 조회합니다. |

재사용 참조: [요청 입력 참조](https://scienceagentbench-research.vercel.app/trace-connections/#methods/feedback-reference) · [피드백 후속 응답](https://scienceagentbench-research.vercel.app/trace-connections/#methods/follow-up-responses) · [후속 코드 실행](https://scienceagentbench-research.vercel.app/trace-connections/#methods/reexecution).

원본 → 저장·조회 경로: Responses·하네스·Python worker·평가기의 기록을 SDK·Relay·OTel/Phoenix·Weave·Docent에 대응합니다. 같은 이벤트가 여러 저장소에 있어도 호출·토큰·비용은 고유 호출별로 한 번만 셉니다.

## 2. 이 정보로 각 역할이 할 수 있는 일

SoT 12 v0.2의 팀 검토안을 참고한 기능별 활용 예시입니다. 실제 담당 배정과 확정 범위는 팀 합의에 따릅니다.

| 역할 | 할 일 | 전달할 산출물 | 이익 |
| --- | --- | --- | --- |
| [Trace 분석](https://scienceagentbench-research.vercel.app/trace-connections/#roles/trace) | 첫 문제 → 전달된 피드백 → 후속 코드 → 제출·판정을 같은 실행에서 대조합니다. | 관측된 위치·후속 행동·모르는 부분을 분리한 대표 사례표 | 어느 구간을 먼저 개선할지, 재현 가능한 근거로 논의할 수 있습니다. |
| [Harness 설계](https://scienceagentbench-research.vercel.app/trace-connections/#roles/harness) | 실패 위치와 상태 전이·코드 채택을 보고, 바꿀 요소와 고정할 정보·예산을 정합니다. | 관측한 병목 → 최소 변경안 → 대조 조건·제거 실험 명세 | 점수 차이를 추가 정보·호출 기회·실행 정책의 변화와 나눠 검증할 수 있습니다. |
| [Runner 운영](https://scienceagentbench-research.vercel.app/trace-connections/#roles/runner) | 준비 입력 → HTTP → 응답 → worker 종료 → 저장 영수증을 순서대로 대조합니다. | 마지막 확인 이벤트·빠진 경계·재개 조건을 적은 장애 기록 | 과제 실패와 인프라·수집 문제를 분리해 중복 실행과 불필요한 재시도를 줄일 수 있습니다. |
| [Task·평가](https://scienceagentbench-research.vercel.app/trace-connections/#roles/evaluation) | 실행 결과, 공개 출력 검사, 선택한 제출물 해시와 최종 평가를 각각 확인합니다. | 실행 성공·형식 통과·최종 판정·평가 불가를 구분한 판정표 | 형식만 고친 사례를 과제 해결로 보고하거나 평가기 문제를 모델 실패로 세는 일을 줄일 수 있습니다. |
| [통계·비용](https://scienceagentbench-research.vercel.app/trace-connections/#roles/analysis) | 실행·시도·고유 호출을 나누고 실패 호출까지 포함해 사용량·시간과 판정 가능 수를 집계합니다. | 조건별 분모·결측·고유 호출 사용량과 추정 비용의 검산표 | 같은 호출을 여러 저장소에서 중복 합산하지 않고, 실패까지 포함한 비교를 할 수 있습니다. |
| [공개·재현](https://scienceagentbench-research.vercel.app/trace-connections/#roles/publication) | 조건·판정·비용 요약에 실행 ID와 원본 이벤트 위치를 붙이고 공개 가능한 범위를 확인합니다. | 조건별 요약 → 실행 → 판정·비용 근거가 연결된 공유 자료 | 다른 팀원이 요약 수치와 해석 범위를 검산하고 자신의 산출물에 인용할 수 있습니다. |

실행·시도·호출·평가를 구분하고 최종 정답·숨은 평가를 모델 피드백과 분리합니다. 오류가 첨부됐다는 관측과 실제 진단 활용·수정의 인과 효과는 다른 주장입니다.

## 3. 이전 저장 근거와 안정성

| 경로 | 마지막 확인 | 남은 확인 |
| --- | --- | --- |
| OpenAI Responses·Logs | 11.22 두 실행 · 저장 응답 10/10, 공식 요약 Baseline 0·DatawiseAgent 9 | 미반환 요약을 복원하지 않음 |
| OpenAI Agents SDK | 메타데이터 2트레이스 수신 | hosted UI 표시 별도 미검증 |
| NVIDIA NeMo Relay / OTel → Phoenix | 실제 기록 투영 23구간 / 저장 스팬 23/23 | 현재 가동 상태·새 실행의 종단 수집 별도 확인 |
| W&B Weave | 세 저장실행 38/38스팬·부모 관계·입출력 토큰 대조 | 자동 금액·hosted UI 미검증 |
| 로컬 Docent · HAL 참고 | 세 저장실행 104 정제 메시지·원본 대응 재조회 | rubric 자동 판정·사람 검토 미실행 |

11.22 두 실행은 모델 10호출·Python 입출력 8구간·SSE 5,002건을 대조한 사례입니다. Weave·Docent에는 11.19의 기존 Python 오류 복구 사례도 포함했습니다. 이 수치는 전체 배치나 미래 실행의 수집 완전성을 뜻하지 않습니다.

**11.28 배포 검증은 화면·링크·분류·누락 표시의 검증입니다.** 수집기의 실시간 생존 상태를 확인한 것으로 표시하지 않습니다. 검증 영수증이 없거나 버전이 다르면 완료 표시를 하지 않습니다.

[배포 검증 영수증](https://scienceagentbench-research.vercel.app/trace-connections/release-verification.json) · [원본 수집 검증 영수증](https://scienceagentbench-research.vercel.app/trace-connections/hal-verification.json) · [버전별 로그 목록](https://scienceagentbench-research.vercel.app/trace-connections/trace-inventory.json)

## 4. 우리가 구현한 연결·검사

| 우리 구성 | 기존 기반 | 연결·활용 | 상태 |
| --- | --- | --- | --- |
| 한 실행으로 묶는 ID 대응표 | HAL의 실행 단위·OTel의 부모 관계를 응용 | run → attempt → call → operation/event와 외부 span·message를 연결합니다. 화면을 바꿔도 같은 실행·호출을 찾아가며 중복 집계를 피합니다. | 기존 기록 대조 |
| 오류가 실제 전달됐는지 검사 | SSCBench의 가시성 구분·AgentRx의 근거 검사를 참고 | 결과와 다음 요청의 ID·해시를 대조하고, 첨부와 후속 응답을 나눠 표시합니다. 오류를 기록만 했는지, 후속 요청까지 전달했는지 확인합니다. | 부분 구현 |
| 문제 위치·증거 부족을 분리 | TRAIL·AgentRx 참고. 논문 전체 진단기 재현은 아님 | Python 예외·빈 코드 제어 진단·최종 중단을 나누고 원본 위치를 보존합니다. 다른 담당자가 같은 증거로 검토하고 수정 후보를 논의합니다. | 구조 검사 적용 |

기존 기법을 응용한 구현입니다. 다른 제품에 없는 기능이나 논문적 독창성을 입증한 주장은 아닙니다.

## 5. 우리 아이디어로 다음에 확보할 방법

**아래 3항목은 미구현 제안입니다.** 기존 수집 기반을 먼저 공유하고 각 후보의 최소 계측·검증 조건을 정합니다.

| 후보 | 새로 확보할 정보·주석 | 해결할 질문 | 확보·검증 조건 |
| --- | --- | --- | --- |
| 선택한 변환 경계의 상태표 (새 직접 관측 후보 · DynaPyt·Revisit 기반) | 정한 경계에서 shape·dtype·NaN/Inf·행 ID 요약을 코드·operation_id와 함께 남깁니다. | 잘못된 값이 처음 나타난 변환을 좁힙니다. | 경계 누락·빈 값·수집 실패를 구분하고 원본 불변·실행 시간 영향을 확인합니다. 우선 모델 입력은 바꾸지 않습니다. |
| 입력·산출물의 버전 연결 (새 접근 관측 + 파생 연결 후보 · noWorkflow 기반) | 현재 파일 해시 계보를 확장해 실제 읽은 버전·변환·출력의 연결 근거를 남깁니다. | 오래된 입력 재사용·덮어쓰기와 어떤 단계가 파일을 만들었는지 확인합니다. | 실제 접근 관측과 경로명 추정을 구분하고, 미계측 라이브러리·파일은 미확인으로 남깁니다. |
| 진단의 근거·누락 정보 명세 (기존 원본의 분석 주석 후보 · TelemetrySuffBench 참고) | 원인 후보·대안·근거 이벤트·필요하지만 없는 기록·판정 보류를 함께 남깁니다. | 현재 로그만으로 모르는 것을 밝혀 다음 계측을 선정합니다. | 같은 관측으로 다른 원인이 가능한 사례에서 보류하는지 사람 기준과 대조합니다. 자동 판정은 미실행입니다. |

새 변수·접근 이벤트는 추가 원본이고, 원인 주석·관계 추정은 파생 기록입니다. 관측값을 모델에게 다시 제공하는 것은 별도의 하네스 변경입니다. 내부 비공개 CoT·provider 내부 단계별 시간·과거 미수집 값은 이 범위에 포함하지 않습니다.

## 근거

- [SoT 12 · 역할·인수인계 기준](https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/issues/40) · [SoT 10 · 실행·비용·실패 기준](https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard/issues/38)
- [OpenAI Agents SDK Tracing](https://openai.github.io/openai-agents-python/tracing/) · [NVIDIA NeMo Relay](https://docs.nvidia.com/nemo/relay/latest/about-nemo-relay/overview) · [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/)
- [HAL](https://arxiv.org/html/2510.11977) · [TRAIL](https://arxiv.org/html/2505.08638v3) · [AgentRx](https://aclanthology.org/2026.findings-emnlp.598/)
- [DynaPyt 원문](https://software-lab.org/publications/fse2022_DynaPyt.pdf)
- [noWorkflow 원문](https://www.vldb.org/pvldb/vol10/p1841-pimentel.pdf)
- [TelemetrySuffBench 원문](https://arxiv.org/abs/2608.07899)

[11.22 기존 범위 문서](./trace-summary-20261122.md) · [논문별 방법·우리 적용 구분](https://scienceagentbench-research.vercel.app/trace-connections/#literature)
