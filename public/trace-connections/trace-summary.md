# Luna 트레이스 요약

2026년 11월 22일 갱신

**모델이 반환한 내용, 하네스가 실행한 코드, 다음 요청에 전달된 피드백을 같은 실행 ID로 연결합니다.** 내부 비공개 CoT는 수집 범위 밖이며 공식 추론 요약의 실제 반환 여부를 기록합니다.

[전체 연결 지도](https://scienceagentbench-research.vercel.app/trace-connections/#methods) · [실제 검증](https://scienceagentbench-research.vercel.app/trace-connections/#checks/live) · [실행별 원본 근거](https://scienceagentbench-research.vercel.app/trace-dashboard.html?run=luna-live-pair-20261122-datawise&view=coverage)

## 이번에 실제로 확인한 것

Luna · low · standard · Level 3에서 두 하네스를 각각 1회 실행했습니다. 출력 상한은 모두 128,000토큰, 호출 상한은 Baseline 1회·DatawiseAgent 40회입니다.

| 확인 항목 | Baseline | DatawiseAgent |
|---|---:|---:|
| 요청 / 응답 / 저장 응답 재조회 | 1 / 1 / 1건 | 9 / 9 / 9건 |
| 공식 추론 요약 | 0개 · API 미반환 | 9개 · 본문 확인 |
| Python 코드·stdout·stderr | 1/1구간 | 7/7구간 |
| SSE 수신 | 1,423건 | 3,579건 |
| Python 오류 / 확인된 복구 | 1 / 0 | 0 / 0 · 분기 미발생 |
| 제어 진단과 후속 전달 | 미발생 | 빈 코드 진단 1건 → 후속 요청 7회 |
| 최종 결과 | 특징값 오류로 실행 실패 · 채점 불가 | 유효 제출 · AUC 0.8957 / F1 0.5935 |

**10개 응답 모두 `store=true`로 재조회됐으며, 실제 SSE 5,002건의 번호 공백·중복·순서 역전은 없었습니다.** Baseline의 요약 0개는 수집 누락과 구분합니다. DatawiseAgent의 제어 진단 대응은 Python 예외를 수정한 self-debugging과 구분합니다. 각 1회는 수집 검증의 관측이며 하네스 성능의 일반적인 우열을 입증하지 않습니다.

Baseline의 API 호출 전 준비 실패는 기록을 보존하고 실행 인자 전달을 수정해 재개했습니다. 실제 모델 호출은 1회이며, 완료된 DatawiseAgent와 기존 실험 결과는 재실행하지 않았습니다.

## 서로 다른 질문에 답하는 원본 기록

| 단계 | 기록의 역할 |
|---|---|
| 요청 준비 | 실험 조건, 요청 입력, 대기열·배정, HTTP 전송 시도 |
| Luna 응답 | 응답·사용량·요약 반환 상태, SSE 수신 순서 |
| Python 실행 | 실행 구간, 코드·stdout·stderr, worker 생명주기, CPU·메모리·I/O 표본 |
| 피드백 전달 | 결과가 다음 요청에 포함된 위치와 해시 |
| 수정·재검증 | 상태 전이, 코드 체크포인트 |
| 제출·채점 | 공개 출력 검사, 제출·해시, 최종 평가, 종료 사유, 앱이 계측한 산출물 계보 |
| 전 구간 | 수집기 상태·저장 실패·전송 수신·저장 재조회 |

지도는 실제 존재를 확인한 원본 기록 **19종**과 이를 재사용하는 참조를 구분합니다. 체크포인트 기록의 존재가 롤백 동작 검증을, 자원 표본이 지연 원인 확정을, 산출물 계보가 모든 파일 접근 감시를 의미하지는 않습니다.

## 수집 도구와 확인 수준

| 도구 | 확인한 범위 | 해석 한계 |
|---|---|---|
| Responses API / Logs | 실제 전송 입력 대조, 응답 10/10 저장 재조회 | 공식 요약은 API가 반환한 범위만 제공 |
| 로컬 하네스·worker | 요청, 코드·출력, 피드백 첨부, 상태, 산출물·평가 | 관측 사실과 원인 해석을 구분 |
| NVIDIA NeMo Relay | 실제 이벤트를 투영한 23구간의 경계·부모 관계 | 원본과 동일한 사실을 독립 호출로 세지 않음 |
| OpenTelemetry → Phoenix | 저장 스팬 23/23 재조회 | 스팬과 원본 기록을 중복 비용으로 합산하지 않음 |
| OpenAI Agents SDK | 두 트레이스의 메타데이터 전송 수신 | OpenAI hosted UI 표시까지 확인한 것은 아님 |
| Langfuse·LangSmith | 레퍼런스·연결 후보 | 현재 서비스 계정 연결·저장 검증은 하지 않음 |

## 참고할 논문과 다음 단계

**원문에서 확인한 방법(P)과 우리 적용 제안(I)을 분리합니다. 아래 논문 시스템 전체를 실행 재현한 것은 아닙니다(U).**

| 논문 | 논문의 실제 방법 | 우리에게 필요한 부분 |
|---|---|---|
| [HAL](https://arxiv.org/html/2510.11977) | Weave로 모델·도구 호출·사용량을 묶고, 정제 transcript를 Docent로 분석 | 실행별 고유 호출·전체 비용과 행동 증거의 연결. §2–3, Appendix A2·A7 |
| [TRAIL](https://arxiv.org/html/2505.08638v3) | OpenTelemetry·OpenInference 구조화 스팬 수집, 사람이 오류 유형·위치를 주석 | API·Python·제어·제출 오류를 같은 기준으로 분류. §3–4, Appendix A.7 |
| [AgentRx](https://aclanthology.org/2026.findings-emnlp.598/) | 적용 조건이 있는 규칙 검사 → 단계별 위반·증거 로그 → 판정 모델 | 첨부 누락·호출 연결 오류부터 결정적으로 검사. §3.1–3.4, Appendix F |
| [Revisit Self-Debugging](https://aclanthology.org/2025.acl-long.881/) | 코드 기본 블록 전후 변수 상태를 순서대로 모아 디버깅 입력으로 제공 | shape·dtype·NaN/Inf 수·행 정렬을 관측하는 후보. §2–4, Appendix D |
| [Who&When](https://proceedings.mlr.press/v267/zhang25cq.html) | 책임 에이전트·결정적 오류 단계 주석, 전체·단계별·이분 탐색 비교 | 구성요소 위치와 실패 단계를 분리. 원 연구는 멀티에이전트 대상. §3–4, Appendix B |

**우선순위 제안은 기존 원본을 보존한 단계별 오류 주석 → AgentRx형 규칙·증거 검사 → 허용된 중간 변수 상태 수집입니다.** 변수를 모델에 피드백하면 실행 조건이 달라집니다. 수집만 하는 조건과 추가 피드백을 주는 조건을 별도로 검증해야 합니다. 진단에 쓰는 보조 모델 호출도 별도 비용으로 남겨야 합니다.

기존 11월 19일의 80회 저장 기록 감사와 실제 Python 오류 복구 사례는 [과거 검증](https://scienceagentbench-research.vercel.app/trace-connections/#checks/feedback)에서 별도로 보존했습니다.


## HAL 수집 연결 검증 — 11.22 갱신

**OpenAI Responses와 Agents SDK를 필수로 유지하며 Weave·Docent를 추가했습니다.** 기존 실제 세 실행을 재생한 결과이며 새 모델 호출은 0회입니다.

| 경로 | 확인한 범위 |
|---|---|
| OpenAI Responses | 저장 응답 10/10 재조회·공식 요약 9개 유지 |
| OpenAI Agents SDK | 2트레이스 메타데이터 전송 수신·hosted UI는 미확인 |
| W&B Weave | 38/38스팬 저장 재조회·부모 관계·입출력 토큰 일치 |
| 로컬 Docent | 3실행·104메시지의 정제 본문·원본 event_id·part 일치 |

11.22 Baseline과 DatawiseAgent, 11.19 Python 오류 복구 사례를 함께 대조했습니다. 자동 rubric 분석·사람 검토·데이터 경계 변수 계측은 아직 수행하지 않았습니다. Weave의 자동 금액도 미검증입니다. 같은 관측의 다른 저장 경로를 독립 로그나 추가 호출로 합산하지 않습니다.

[실행별 수집 상태](https://scienceagentbench-research.vercel.app/trace-dashboard.html?run=luna-live-pair-20261122-datawise&view=coverage) · [정제된 검증 수치](https://scienceagentbench-research.vercel.app/trace-connections/hal-verification.json)
