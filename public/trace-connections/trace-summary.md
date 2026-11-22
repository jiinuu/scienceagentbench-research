# 트레이스 실행 계획과 추적 범위 — 최종 갱신

2026년 11월 22일 · 기존 실제 실행 3건의 저장 기록 재생 · 추가 모델 호출 0회

**API 입력·응답부터 실제 Python 실행·피드백 전달·수정·제출·평가까지, 계측한 경계의 활동을 원본 ID로 연결합니다. OpenAI Responses·Agents SDK를 필수로 유지했고 Weave·Docent 저장·재조회를 추가 확인했습니다. 내부 CoT·미수집 변수·수정의 인과 효과까지 확인하는 범위는 아닙니다.**

[전체 연결도](https://scienceagentbench-research.vercel.app/trace-connections/#methods) · [현재 실행 계획](https://scienceagentbench-research.vercel.app/trace-connections/#plan) · [확보한 로그](https://scienceagentbench-research.vercel.app/trace-connections/#scope/records) · [다른 도구와 비교](https://scienceagentbench-research.vercel.app/trace-connections/#scope/tools) · [추적 한계](https://scienceagentbench-research.vercel.app/trace-connections/#scope/limits) · [HAL 검증](https://scienceagentbench-research.vercel.app/trace-connections/#checks/hal)

**최신 업데이트는 첫 연결도 안에 직접 반영했습니다.** 도구 행과 실행 단계 열을 유지하고 Phoenix·Weave·Docent를 각각 표시했습니다. Weave는 메타데이터, Docent는 정제 본문이며 해당 단계의 칸을 누르면 출처·연결 ID·검증 범위를 아래에서 확인합니다. 미구현·미실행 항목은 같은 표의 후속 행에 구분했습니다. 표의 행 수나 참조 칸 수를 독립 원본 로그 종류에 더하지 않습니다.

## 1. 최종 연결·검증 상태

| 경로 | 실제 확인 | 분모·해석 범위 |
|---|---|---|
| OpenAI Responses · 필수 | 10/10 응답 재조회 · 공식 요약 9개 | 11.22 두 실행. Baseline 요약 0개는 API 미반환입니다. |
| OpenAI Agents SDK · 필수 | 2트레이스 전송 수신 | 메타데이터 투영. hosted UI 표시는 별도 미확인입니다. |
| NVIDIA Relay · Phoenix | 23구간 · 저장 스팬 23/23 | 11.22 두 실행의 기존 경계·부모/저장 검증을 유지합니다. |
| W&B Weave | 38/38스팬 재조회 | 세 저장실행. 루트 3·모델 19·Python 16, 부모·입출력 토큰 대조. |
| 로컬 Docent | 3실행 · 104메시지 재조회 | 정제 본문·event_id·part 일치. 자동 분석·사람 검토는 후속입니다. |

11.22 실제 두 실행에서는 준비 입력·실제 전송·응답 10쌍, **Python 입출력 8/8구간과 SSE 5,002건**을 대조했습니다. 스트림의 번호 공백·중복·순서 역전은 없었습니다. DatawiseAgent의 빈 코드 제어 진단 대응과 Python 예외 복구는 구분하며, 이번 DatawiseAgent 실행의 Python 오류 복구 분기는 미발생입니다.

OpenAI는 11.22 두 실행, Weave·Docent는 그 두 실행과 11.19 Python 오류 복구 사례를 확인했습니다. **38스팬·104메시지는 원본 로그 종류나 추가 모델 호출 수가 아닙니다.** 원본 기록 19종과 그 원본을 재사용하는 참조 3종을 구분합니다.

수집기의 수신·저장 성공과 과제의 유효 제출·점수 달성은 다릅니다. SDK·Weave hosted UI, Weave 자동 금액, 모든 미래 실행의 HAL 자동 동기화는 별도 미검증입니다. 원본 해시·부모 관계·사용량·정제 본문 대응을 확인했으며 기존 결과를 보존했습니다.

## 2. 실행 계획지도

| 단계 | 상태 | 현재 확인·다음 행동 |
|---|---|---|
| 1. 기준 기록 고정 | 완료 | 서로 다른 문제를 담은 기존 세 실행을 원본 ID와 해시로 고정했습니다. |
| 2. OpenAI·실행 관측 | 완료 | Responses와 Agents SDK를 필수로 유지하고 실제 전송·응답·Python 입출력을 연결했습니다. |
| 3. HAL 저장 연결 | 완료 | 같은 관측을 Weave 메타데이터와 로컬 Docent 정제 transcript로 저장·재조회했습니다. |
| 4. 행동·오류 분석 | 일부 | 원본에 연결한 결정적 검사는 적용했습니다. Docent 자동 판정과 사람 검토는 남아 있습니다. |
| 5. 변수 경계 계측 | 후속 | 전처리 직후·학습 직전의 변수 상태를 기록하는 계측은 아직 추가하지 않았습니다. |
| 6. 통합 실제 확인 | 후속 | HAL과 후속 계측까지 함께 켠 새로운 작은 실험은 아직 실행하지 않았습니다. |

계획도의 완료는 명시한 검증 범위에 대한 표시입니다. HAL의 전체 분석 절차를 재현했다는 뜻은 아닙니다. Docent의 rubric·분석 모델·표본·예산을 정한 뒤 사람 검토를 수행하고, 선택한 변수 경계를 계측한 후 작은 실제 실행으로 범위를 확대합니다.

## 3. 현재 확보한 원본 로그 전체 — 19종

| 구간 | 원본 기록 · 항목을 누르면 지도 근거 |
|---|---|
| ① 요청 준비 | [실험 조건](https://scienceagentbench-research.vercel.app/trace-connections/#methods/trial-config) · [요청 입력](https://scienceagentbench-research.vercel.app/trace-connections/#methods/request-input) · [대기열·배정](https://scienceagentbench-research.vercel.app/trace-connections/#methods/queue-events) · [HTTP 전송 시도](https://scienceagentbench-research.vercel.app/trace-connections/#methods/transport-attempt) |
| ② Luna 응답 | [최종 응답·사용량](https://scienceagentbench-research.vercel.app/trace-connections/#methods/model-response) · [스트림 수신 순서](https://scienceagentbench-research.vercel.app/trace-connections/#methods/stream-receipt) |
| ③ Python 실행 | [Python 실행 구간](https://scienceagentbench-research.vercel.app/trace-connections/#methods/python-execution) · [실행 진단·출력](https://scienceagentbench-research.vercel.app/trace-connections/#methods/execution-result) · [worker 가동·종료](https://scienceagentbench-research.vercel.app/trace-connections/#methods/worker-lifecycle) · [CPU·메모리·I/O](https://scienceagentbench-research.vercel.app/trace-connections/#methods/resource-sample) |
| ④ 피드백 전달 | [결과 첨부·제외](https://scienceagentbench-research.vercel.app/trace-connections/#methods/attachment) |
| ⑤ 수정·재검증 | [하네스 상태 전이](https://scienceagentbench-research.vercel.app/trace-connections/#methods/state-transition) · [코드 체크포인트](https://scienceagentbench-research.vercel.app/trace-connections/#methods/checkpoint) |
| ⑥ 제출·채점 | [공개 출력 검사](https://scienceagentbench-research.vercel.app/trace-connections/#methods/public-validation) · [제출 파일·해시](https://scienceagentbench-research.vercel.app/trace-connections/#methods/submission) · [채점 결과](https://scienceagentbench-research.vercel.app/trace-connections/#methods/evaluation) · [실행 종료 사유](https://scienceagentbench-research.vercel.app/trace-connections/#methods/termination) · [파일 생성·변경](https://scienceagentbench-research.vercel.app/trace-connections/#methods/artifact-lineage) |
| 전 구간 · 수집 상태 | [전 구간 · 수집기 상태](https://scienceagentbench-research.vercel.app/trace-connections/#methods/collector-health) |

**원본 재사용 참조 3종:** [요청 입력 참조](https://scienceagentbench-research.vercel.app/trace-connections/#methods/feedback-reference) · [피드백 후속 응답](https://scienceagentbench-research.vercel.app/trace-connections/#methods/follow-up-responses) · [후속 코드 실행](https://scienceagentbench-research.vercel.app/trace-connections/#methods/reexecution).

19종은 분류 목록입니다. 모든 실행에서 19종이 전부 발생한다는 뜻은 아닙니다. Baseline의 자동 복구 분기, 반환되지 않은 요약, 요청하지 않은 native tool call처럼 미발생·미반환인 상태를 누락과 구분합니다. 요청·응답·Python 코드·stdout·stderr의 전체 본문은 로컬·허용된 보호 화면에서 보존하고 공개 지도에는 정제된 범위와 수치를 제시합니다.

## 4. 다른 방법과 어디가 다른가

| 도구·방법 | 공식 지원 범위 | 우리 환경에서 확인한 범위 | 현재 경계 |
|---|---|---|---|
| OpenAI Responses·Logs | API 입력·출력 항목·상태·사용량과 지원 시 공식 요약을 확인합니다. [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/retrieve) · [공식 추론 요약](https://developers.openai.com/api/docs/guides/reasoning#reasoning-summaries) | 필수 유지. 저장 응답 10/10과 요약 반환 상태를 대조했습니다. | 로컬 Python 실행·OS 자원·결과의 후속 첨부는 앱 계측으로 연결합니다. |
| OpenAI Agents SDK | SDK가 실행한 모델·함수 도구·handoff·guardrail과 custom span을 기록할 수 있습니다. [Agents SDK](https://openai.github.io/openai-agents-python/tracing/) | 기존 하네스는 유지하고 실제 관측의 메타데이터 2트레이스 수신을 확인했습니다. | SDK Runner로 이관한 구현이 아닙니다. 임의 subprocess를 자동 추적하거나 내부 CoT를 공개하지 않습니다. hosted UI는 미확인입니다. |
| Relay · OTel → Phoenix·Weave | Relay는 감싼 작업의 생명주기, OTel은 구간·부모 관계를 전달하고 저장소는 이를 조회합니다. [NVIDIA Relay](https://docs.nvidia.com/nemo/relay/latest/about-nemo-relay/overview) · [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/) · [Weave OTLP](https://docs.coreweave.com/products/wandb/weave/guides/tracking/trace-agents-otel) | 실제 기록 투영. Relay 23구간, Phoenix 23/23, Weave 38/38 저장 스팬을 대조했습니다. | 계측하지 않은 행동을 자동 복원하지 않습니다. 여러 저장소의 같은 호출·사용량을 다시 더하지 않습니다. Weave 자동 금액은 미검증입니다. |
| Docent · HAL 분석 | transcript를 행동 기준에 따라 탐색·분석하고 근거를 검토합니다. [Docent](https://transluce.org/docent) · [HAL](https://arxiv.org/html/2510.11977) | 로컬 Docent 3실행·104메시지의 정제 본문·이벤트 대응을 재조회했습니다. | 저장 검증까지입니다. rubric 자동 분석·사람 검토와 논문 전체 절차 재현은 미실행입니다. |
| LangSmith · Langfuse | 클라이언트 래퍼·함수 계측 등으로 요청·응답·도구·시간·비용·평가를 모아 볼 수 있습니다. [LangSmith](https://docs.langchain.com/langsmith/trace-openai) · [Langfuse](https://langfuse.com/docs/observability/overview) | UI 참고·추가 저장 후보입니다. 우리 계정으로 전송·저장을 검증하지 않았습니다. | 우리만 가능한 기능이라는 비교가 아닙니다. 우리 구성의 초점은 원본 이벤트와 실제 Python·피드백·평가를 대조하는 방식입니다. |

이 표는 지원 기능과 우리 실증 범위의 비교입니다. 다른 도구에 없는 기능을 독자적으로 만들었다거나 전체 제품보다 우수하다는 의미는 아닙니다. 우리 구현의 초점은 고유 ID·원본 해시로 실제 전송·실행·오류 전달·산출물·평가를 대조하는 데 있습니다.

## 5. 어디까지 관측할 수 있나

| 범위 | 상태 | 확인 가능한 것 | 관측·해석 한계 |
|---|---|---|---|
| API 응답과 공식 추론 요약 | 확인 | 설정·응답 ID·상태·출력·반환된 요약·토큰·캐시를 확인합니다. | 요약 0개는 API 미반환일 수 있습니다. 요약은 내부 CoT 원문이나 사고 과정 전체가 아닙니다. [공식 추론 요약](https://developers.openai.com/api/docs/guides/reasoning#reasoning-summaries) |
| 시간·HTTP·SSE | 확인 | 앱 전송 시도·응답 헤더·SSE 수신 순서·수신 시각·실행 구간을 대조합니다. | 앱에서 관측한 시간입니다. 모델 서버의 내부 큐·GPU 커널·내부 추론 단계별 시간을 분해하지 못합니다. [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/retrieve) |
| 도구·Python·프로세스 | 확인 | 하네스가 실제 실행한 코드·stdout·stderr·종료와 worker·자원 표본을 봅니다. | native OpenAI tool call과 하네스 Python은 별개입니다. 이번 실행에 native tool call이 없다는 것이 Python 수집 누락을 뜻하지 않습니다. [Agents SDK](https://openai.github.io/openai-agents-python/tracing/) |
| 피드백·수정·제출·비용 | 확인·일부 | 오류의 입력 첨부·후속 응답·코드 변화·선택한 산출물 해시·별도 평가·사용량/가격표 기반 추정 비용을 잇습니다. | 첨부는 오류를 실제 활용했다는 증명이 아닙니다. 비용 추정은 실제 청구액과 다르며, 경로 비교만으로 수정의 인과 효과를 확정하지 않습니다. [OpenTelemetry](https://opentelemetry.io/docs/concepts/signals/traces/) |
| 변수·라이브러리·파일 내부 | 추가 필요 | 명시적으로 출력·계측한 상태와 산출물 경계만 관측합니다. | 모든 변수 변화·pandas 내부 함수·임의 파일 접근·전체 OS 시스템 콜은 수집하지 않습니다. 경계 변수 계측은 후속입니다. |
| 수집기 업데이트와 행동 판정 | 일부·후속 | 수신·재조회 영수증과 대시보드의 건수·시각은 확인할 수 있습니다. | 설정→재전송→검증 작업 전체의 통합 타임라인, Docent 자동 판정·사람 검토는 남아 있습니다. 과거 미수집 정보는 새 저장소로 되살리지 못합니다. [HAL](https://arxiv.org/html/2510.11977) |

**공식 추론 요약은 공개된 응답 항목이며 내부 사고 과정의 원문이 아닙니다.** 내부 CoT와 서버 내부 단계별 시간은 외부 트레이스 도구를 추가해도 이 API의 공개 관측값으로 얻을 수 없습니다. 과거에 수집하지 않은 변수·파일 접근도 저장소 추가만으로 복원되지 않습니다.

## 6. 로그의 관계와 업데이트 이력

`run_id → attempt_id → call_id`로 실행·시도·호출을 구분합니다. 실제 전송은 `transport_attempt_id·x-request-id`, 응답은 `response_id`, Python은 `operation_id`, 원본은 `event_id·part`로 연결합니다. 외부 `trace_id·span_id` 및 Docent transcript는 같은 원본의 대응표를 참조합니다.

설정·재전송·수신·재조회 영수증은 로컬 검증 기록에 보존하고, 지도·대시보드에는 건수·확인 시각·범위를 표시합니다. **수집기 작업 전체를 에이전트 실행 타임라인에 합친 기능은 아직 구현하지 않았습니다.** 과거 이력의 시각이나 과정을 새로 만들어 넣지 않습니다.

오류의 입력 첨부 → 후속 응답 수신 → 실제 진단 활용 → 수정 효과를 구별합니다. 같은 응답을 SDK·Relay·Phoenix·Weave에서 보더라도 토큰·추정 비용은 고유 호출별로 한 번 집계하며 실제 청구액과 구분합니다.

## 검증 근거

저장 검증 원본 시각: `2026-11-22T08:49:20.314041+00:00`. 화면은 1280×720·1440×900 데스크톱에서 확인했으며, 긴 비교·한계는 다음 버튼으로 나누고 상세 근거는 접어 두었습니다.

[정제된 HAL 검증 수치](https://scienceagentbench-research.vercel.app/trace-connections/hal-verification.json) · [실행별 수집 도구](https://scienceagentbench-research.vercel.app/trace-dashboard.html?run=luna-live-pair-20261122-datawise&view=sources)
