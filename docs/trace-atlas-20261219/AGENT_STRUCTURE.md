# 실행별 에이전트 구조 연결

Runner와 Agent harness는 별도 영역입니다. Model은 Agent harness의 구성요소입니다.
작업 Docker와 평가기는 하네스 내부의 논리 단계와 별도 실행 환경으로 표시합니다.

## 화면에서 사용

1. 기존 팀 대시보드의 3D 지도를 엽니다.
2. 하네스 오른쪽의 설정 버튼에서 Mermaid 또는 구조 JSON을 입력합니다.
3. 적용하면 현재 실험의 보기 구조가 바뀝니다. 원본 실행 기록은 바뀌지 않습니다.

이 설정은 해당 브라우저·실행 ID별로 저장됩니다. 저장된 실행 구조로 되돌릴 수 있습니다.
현재 구조 JSON을 내려받아 다른 환경에서도 같은 구조를 사용할 수 있습니다.

지원 Mermaid는 flowchart LR/TD, A[이름], A --> B, A -->|설명| B, subgraph입니다.
HTML·클릭 명령·스타일 지시문은 지원하지 않습니다. 에이전트 내부 구조만 입력합니다.

```mermaid
flowchart LR
  context[입력 맥락] --> model[Model]
  model --> action[응답 해석]
  feedback[실행 결과 반영] --> context
```

## Python 코드에서 구조 추출

```sh
python export_agent_structure.py --source harness.py --entry run --model-call on_model --output agent-structure.json
```

표준 라이브러리만 사용합니다. 대상 파일을 import하거나 실행하지 않습니다.
한 파일의 선택 함수에서 도달 가능한 함수·메서드·중첩 함수 호출을 AST로 추출합니다.
Model API 경계는 .responses.create 또는 명시한 --model-call 콜백입니다.
노드에 파일명·행·함수명, evidence에 파일 SHA-256과 진입점을 저장합니다.
코드 본문·상수·비밀번호를 내보내지 않습니다.

정적 호출 관계는 실행 순서와 다릅니다. 조건·반복·동적 디스패치·다른 파일 내부는 복원하지 않습니다.
해석하지 못한 호출은 evidence.unresolved에 남깁니다. 실행 여부와 전달 본문은 실제 사건으로 확인합니다.

## 실행 자료에 등록

추출·검토한 JSON을 run.taskMap.agentStructure에 저장하면 조회 시 자동으로 읽습니다.
필드가 없으면 기존 관측 사건으로 기본 흐름을 표시하고 내부 코드 구조 미등록으로 표기합니다.

```json
{
  "version": "1",
  "name": "Self-Debug",
  "origin": "recorded",
  "nodes": [
    {"id":"input","label":"입력 구성","kind":"context","eventKinds":["request_input"]},
    {"id":"model","label":"Model","kind":"model","eventKinds":["model_response"]},
    {"id":"feedback","label":"결과 반영","kind":"observation","eventKinds":["attachment"]}
  ],
  "edges": [
    {"source":"input","target":"model","label":"요청"},
    {"source":"feedback","target":"input","label":"다음 맥락"}
  ]
}
```

origin: recorded(실행에 등록), static(AST), mermaid(입력), observed(로그 기반)입니다.
node.kind: model, context, control, memory, action, observation, function입니다.
eventKinds는 이미 수집하는 사건 종류에 연결합니다.
함수별 로그에 details.code_file·details.code_symbol이 있으면 source의 파일·함수와 정확히 비교합니다.
이 업데이트는 임의 함수에 새 로그를 자동 삽입하는 수집기는 아닙니다.

기존 task map 생성 도구에는 --agent-structure agent-structure.json 선택 인자를 추가했습니다.
생성한 task map은 기존 실행 자료의 taskMap으로 연결합니다. 공용 수집 API의 인증은 그대로 사용합니다.

## 화살표의 입출력

Model 응답 → Runner 실행 전달 → Docker 결과 → 다음 요청을 사건 ID로 연결합니다.
화살표·코드 흐름 버튼을 누르면 재생을 멈추고 그 기록의 코드·입력·stdout·stderr·원본 위치를 엽니다.
Runner → Model에서는 원본 결과 ID·첨부 ID·요청 ID와 실제 요청 본문을 함께 확인합니다.
동일 호출의 여러 실행은 명확한 실행 ID가 없으면 한 셀로 단정하지 않습니다.
시작 사건 없는 옛 실행은 결과 사건을 연결하고 시작 사건 미수집으로 표시합니다.
정적·입력 구조의 연결선만으로 실제 전달을 완료했다고 표시하지 않습니다.
