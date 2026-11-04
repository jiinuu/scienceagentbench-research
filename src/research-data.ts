export const paper = "https://arxiv.org/html/2410.05080v2";
export const lunaDocs = "https://developers.openai.com/api/docs/models/gpt-6-luna";
export const repo = "https://github.com/Generoustandard/OpenAI-Science-Agent-Leaderboard";
export const domains = [
  {name:"생물정보학", code:"BIO", values:[34.8,39.1,3.4,7.7], note:"모델 개발과 데이터 처리에서 오류가 두드러졌다. 저자들은 세포 이미지와 유전자 데이터 등 이질적인 입력을 처리하는 어려움을 지목한다."},
  {name:"계산화학", code:"CHEM", values:[26.1,34.8,11.9,9.2], note:"모델 개발이 가장 높고 데이터 처리가 뒤따랐다. ClinTox에서는 SMILES 파싱, 특징 변환, 두 타깃의 매핑을 별도로 기록한다."},
  {name:"지리정보과학", code:"GEO", values:[null,null,25.4,15.4], note:"표시된 범주 중 데이터 분석이 가장 높다. 저자들은 GeoPandas 등 분야별 라이브러리의 잘못된 API 사용을 사례로 든다."},
  {name:"심리·인지신경과학", code:"PSY", values:[8.7,8.7,28.8,15.4], note:"데이터 분석에서 가장 높은 오류율이 나타났다. 저자들은 BioPsyKit 같은 전문 도구를 사용할 때 잘못되거나 존재하지 않는 API를 생성한다고 설명한다."},
];
export const categories = ["데이터 처리","모델 개발","데이터 분석","정보 시각화"];
export const original = [
  {
    name: "Direct Prompting", ref: "§3 · H.1", summary: "한 번에 Python 프로그램 생성",
    runtime: "생성 중 실행 환경 접근 없음", feedback: "없음", controls: "첫 응답 코드 추출과 실행기 고정",
  },
  {
    name: "OpenHands CodeAct", ref: "§3 · E.1 · H.3", summary: "도구를 쓰는 대화형 에이전트",
    runtime: "CodeActAgent v1.9 · Python, Bash, 브라우저",
    feedback: "에이전트가 직접 실행 결과를 관찰하고 수정", controls: "도구 정책, 이미지 버전, 행동·시간 한도 고정",
  },
  {
    name: "Self-Debug", ref: "§3 · H.2", summary: "실행 오류를 받아 코드 수정",
    runtime: "외부 실행기 · pipreqs와 pip-tools로 의존성 구성",
    feedback: "시험 오류로 최대 10회 수정. 통과하거나 직전 코드와 같으면 조기 종료", controls: "동일한 오류 정보, 수정 횟수와 중단 규칙 고정",
  },
] satisfies { name: string; ref: string; summary: string; runtime: string; feedback: string; controls: string }[];
export const candidates = [
  {name:"OpenHands", type:"범용 에이전트 런타임", mechanism:"샌드박스에서 코드·셸·웹 도구를 연결", reason:"원 논문과 가장 직접적으로 비교할 수 있다. 파일 탐색부터 실행까지의 행동 기록을 ClinTox에서 공통 형식으로 남긴다.", cost:"Luna 모델 연결과 샌드박스 호환성 검증. 네트워크와 테스트 라벨 접근 정책 명시.", citation:"Wang et al. · ICLR 2025", url:"https://arxiv.org/abs/2407.16741", acl:"E2EDev · 실험 기준선", aclUrl:"https://aclanthology.org/2026.acl-long.1618.pdf", count:"24", index:"W4403885061"},
  {name:"SWE-agent", type:"코딩 에이전트 런타임", mechanism:"파일 탐색·편집·테스트에 특화된 인터페이스", reason:"파일과 실행 도구의 인터페이스만 바꿨을 때 잘못된 파일 선택이나 불필요한 재실행이 줄어드는지 측정할 수 있다.", cost:"이슈 패치 대신 독립 실행 스크립트와 예측 파일을 내도록 과제 어댑터 구성.", citation:"Yang et al. · NeurIPS 2024", url:"https://arxiv.org/abs/2405.15793", acl:"SecureVibeBench · 실험 기준선", aclUrl:"https://aclanthology.org/2026.acl-long.1107.pdf", count:"273", index:"W7103754783"},
  {name:"Agentless", type:"고정 단계 비교 기준선", mechanism:"문제 위치 찾기 → 수정 → 후보 검증", reason:"자율 도구 선택의 효과를 고정된 데이터 확인·코드 생성·검증 절차와 비교할 수 있다.", cost:"원래 패치 중심 절차를 바꾸는 지점과 후보 선택 규칙을 공개.", citation:"Xia et al. · arXiv 2024", url:"https://arxiv.org/abs/2407.01489", acl:"Taming System Complexity · Table 5", aclUrl:"https://aclanthology.org/2026.acl-long.862.pdf", count:"24", index:"W4400337928"},
  {name:"Inspect AI", type:"공통 평가 인프라", mechanism:"Dataset · Solver · Scorer를 분리하고 실행 로그 저장", reason:"모든 에이전트에 동일한 데이터 계약과 채점을 적용하고, 모델·런타임과 평가기 변경을 독립적으로 비교할 수 있다.", cost:"두 평가기를 scorer로 감싸고 실행기별 산출물·오류 어댑터를 만든다.", citation:"UK AISI · 공식 문서 / SciCode 연동", url:"https://inspect.aisi.org.uk/"},
];
export const phases = ["과제 계약","입력과 환경","작동 확인","비교 실행","채점과 보존","사후 분석"];
export const plans = {
  ClinTox: [
    ["분류 계약 고정", "저장소 80:10:10 분할(1,187 / 148 / 149)과 두 이진 라벨을 명세한다. ScienceAgentBench verified 원본 재현은 별도의 실험 ID와 공식 아티팩트로 관리한다.", "분할·평가기 SHA-256, 타깃 정의"],
    ["공개 입력과 비공개 평가 분리", "학습·검증 CSV와 SMILES 전용 테스트 입력을 읽기 전용으로 제공한다. 정답 파일은 평가기 전용 경로에 둔다. Python 3.12 및 저장소 lock 파일을 사용한다.", "입력 manifest, 의존성 lock, 접근 정책"],
    ["준비와 최소 기준선 확인", "저장소 runner의 --prepare-only로 task card를 생성한다. Morgan fingerprint와 단순 분류기로 검증 데이터까지 smoke run을 하고, SMILES 파싱 실패와 확률 범위를 확인한다.", "준비 로그, 검증 예측, 실패한 분자 수"],
    ["동일 조건으로 반복", "같은 모델·지식 수준·분할에서 하네스만 바꾼다. 지식 주입이나 토큰 예산 효과는 별도 실험으로 분리한다. 유효 실행 여부와 비용을 모든 시도에서 수집한다.", "run manifest, 모델·시드·예산, 생성 코드"],
    ["행 정렬과 두 타깃 평가", "pred_results/clintox_test_pred.csv의 SMILES 순서와 FDA_APPROVED·CT_TOX 확률을 검증한다. 저장소 공식 점수는 0.5 기준 태스크별 양성 F1의 평균이다. ROC-AUC·AP와 타깃별 점수를 같이 기록한다.", "평가 JSON, 타깃별 지표, 예측 CSV"],
    ["오류가 시작된 단계 확인", "SMILES 파싱·특징 생성·타깃 매핑·불균형·행 정렬에서 최초 실패를 기록한다. 이전 성공 코드까지 재실행하고 체크 추가 전후의 비용과 성능을 비교한다.", "실패 사례, 재현 명령, 교정 전후 차이"],
  ],
  "Luna API": [
    ["모델과 비교 질문 고정", "Responses API 모델 ID는 gpt-6-luna. ClinTox 과제에서 Direct, Self-Debug, CodeAct를 비교할 때 Luna와 reasoning effort를 공통으로 고정한다.", "모델 ID, effort, 비교 가설"],
    ["프로젝트 접근 확인", "실험 머신에서 프로젝트의 모델 목록을 확인한다. 자격 증명은 모델 호출 프로세스에만 주입하고 생성 코드 실행 환경에서 제거한다.", "접근 확인 상태, SDK 버전"],
    ["최소 응답 확인", "Responses API에서 작은 텍스트 요청을 1회 보내 모델 접근, 응답 형식, usage 기록을 확인한다. 하네스별 코드 추출과 도구 호출 호환성도 검증한다.", "응답 ID, 오류 상태, 입·출력 토큰"],
    ["Luna 조건으로 실행", "현재 공식 ClinTox runner는 gpt-5.6-sol을 강제한다. Luna는 별도 연구 설정과 실행 ID로 관리한다. 현재 runner의 Responses 분기는 GPT-5 계열만 대상으로 하므로, GPT-6 Luna를 지원하는 실행 어댑터를 준비한 뒤 반복한다. 하네스별 도구·피드백 차이를 기록한다.", "모델 요청 설정, 실행 환경, 조건별 코드"],
    ["실행률과 비용 분리", "전송·할당량 오류와 과제 실패를 구분한다. 시도별 성공, F1, 토큰, 도구 비용, 시간과 지연을 기록하고 공통 예산 아래 하네스 차이를 비교한다.", "요청·실행 로그, 점수, 비용"],
    ["변경을 재실행으로 검증", "실패 로그를 재생해 피드백이나 입력 검사 한 가지만 바꾼다. 동일 모델과 데이터로 재실행해 성공률과 비용 변화, 부작용을 기록한다.", "실패 분류, 재현 명령, 개선 전후 결과"],
  ],
};
export const questions = [
  {group:"평가 공백", prompt:"ScienceAgentBench가 지적한 평가 공백은 무엇인가요? 표 2에서 그 주장을 뒷받침하는 비교와 약화할 수 있는 비교를 각각 찾아보세요."},
  {group:"비교의 단위", prompt:"같은 프로그램이라도 함수 테스트, 가설의 적합성, 산출물 검사에서 다른 결론이 나올 수 있나요? 논문 속 과제 하나로 생각해 보세요."},
  {group:"성공률 읽기", prompt:"과제별 세 번 중 최선의 실행을 고르는 방식과 세 번의 평균은 각각 어떤 질문에 답하나요? 표 3과 부록 D를 비교해 보세요."},
  {group:"분야 대표성", prompt:"네 분야가 실제 연구를 어느 정도 대표하나요? 부록 I의 출처와 부록 A의 언어·실행 시간 제한을 함께 보세요."},
  {group:"주장의 범위", prompt:"이 벤치마크로 검증할 수 있는 자동화 능력과 추가 검증이 필요한 능력은 각각 무엇인가요? 근거가 있는 구절을 찾아보세요."},
];