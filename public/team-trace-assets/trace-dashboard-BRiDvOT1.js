const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./trace-dashboard-ZTSShNzk.js","./trace-dashboard-2K9wdeLK.js","./trace-dashboard-BHe-jwch.js","./trace-dashboard-DG4zqEDJ.css","./trace-dashboard-DsF7k-Jl.js","./trace-dashboard-BWfdS8YM.js","./trace-dashboard-fHHITS4R.js","./trace-dashboard-BV7H03GA.js","./trace-dashboard-COPRMtiY.js","./trace-dashboard-Dkpb06Uc.js","./trace-dashboard-yzc2QEfL.js","./trace-dashboard-RIiUbVM9.js","./trace-dashboard-uPpeIXav2.js","./trace-dashboard-CSKSodPl2.js","./trace-dashboard-D_5Yvuft2.js","./trace-dashboard-DmVhXMW42.js","./trace-dashboard-CKpp7wRW2.js","./trace-dashboard-Cj35z9PR.js","./trace-dashboard-CBP9xsok2.js","./trace-dashboard-ke5M_wBu2.js","./trace-dashboard-BdaQ0IIC2.js","./trace-dashboard-CccxWQjg2.js"])))=>i.map(i=>d[i]);
import{_ as e,i as t,t as n}from"./trace-dashboard-2K9wdeLK.js";var r=e(),i=t(),a=(e,t=!1)=>{let n={instruction_delivery:`D`,request_input:`L`,model_response:`L`,model_error:`L`,python_execution:`W`,public_validation:`G`,submission:`S`,evaluation:`E`,run_start:`R`};return`flowchart TB
  M["실험 기억 · 선택 설정"] --> R["② Runner · 실행기<br/>도구 정책 · 예산"]
  TASK["① TASK"] --> R
  subgraph FILES["태스크 폴더 · 공통 주요 파일"]
    direction TB
    PUB["task_card.yaml · 공개 항목만<br/>input/<br/>├ train.csv<br/>├ test_inputs.csv<br/>├ data_dictionary.md<br/>└ decision_report_schema.json"]
    PRIV["evaluator/ · 평가 전용<br/>├ score.py<br/>└ test_labels.csv"]
  end
  PUB --> TASK
  R -->|매 호출| D["요청 입력 확인<br/>원문 대조 · 전송 요청 연결"]
  D -->|과제·관측 결과 전달| L["③ Luna API"]
  L -->|다음 행동 선택| R
  R -->|자료 확인 · 코드 작성·실행| W["④ 실행별 Docker<br/>작업 공간 · Python"]
  W -->|수치 · 파일 · 오류| R
  R -->|후보 제출 · 사전 검사| F["후보 스냅샷 · 형식 검사"]
  F --> G["과학 검증 Gate"]
  G -->|active에서 수정 진단| R
  R --> T["호출 · 오류 · 예산 장부"]
  F --> T
  G --> T
  G -->|Luna가 제출 확정| S["⑤ 제출 파일·해시 저장"]
  S --> P["${t?`별도 채점 Docker<br/>저장된 예측 CSV 읽기`:`깨끗한 Docker에서<br/>재실행`}"]
  P --> E["⑥ 별도 로컬 평가"]
  PRIV -. 채점 코드·정답 .-> E
  H["비공개 평가 정답"] -.-> E
  E --> B["결과표 · 실패 원인 · 비교"]
  classDef default fill:#f0ebff,stroke:#b5a1ed,color:#263044;
  classDef public fill:#e8f5ef,stroke:#8fc3ac,color:#145445;
  classDef private fill:#fff0f1,stroke:#ef8792,color:#ae2435;
  classDef active fill:#dbeafe,stroke:#2563eb,stroke-width:3px,color:#172554;
  linkStyle 17,18 stroke:#d43749,stroke-width:2px;
  class PUB public;
  class PRIV,H private;
  ${n[e??``]?`class ${n[e]} active;`:``}`},o=Promise.resolve();function s({selected:e,run:t}){let s=t?.condition.harness?.startsWith(`paper-`)??!1,c=(0,r.useRef)(null),l=(0,r.useId)().replace(/[^a-zA-Z0-9]/g,``),[u,d]=(0,r.useState)(!1),[f,p]=(0,r.useState)(!0),[m,h]=(0,r.useState)(!1);return(0,r.useEffect)(()=>{if(!m)return;let e=e=>{e.key===`Escape`&&h(!1)};return document.addEventListener(`keydown`,e),()=>document.removeEventListener(`keydown`,e)},[m]),(0,r.useEffect)(()=>{if(!f)return;let t=!1;return o=o.catch(()=>{}).then(async()=>{try{let{default:r}=await n(async()=>{let{default:e}=await import(`./trace-dashboard-ZTSShNzk.js`);return{default:e}},__vite__mapDeps([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21]),import.meta.url);if(t)return;r.initialize({startOnLoad:!1,securityLevel:`strict`,theme:`base`,themeVariables:{fontFamily:`Arial, sans-serif`,fontSize:`14px`,primaryColor:`#f5f7fa`,primaryTextColor:`#344054`,primaryBorderColor:`#cdd5df`,lineColor:`#98a2b3`,clusterBkg:`#fafbfc`,clusterBorder:`#cdd5df`},flowchart:{htmlLabels:!1,curve:`linear`,nodeSpacing:15,rankSpacing:22}});let{svg:i}=await r.render(`evaluation-${l}-${Date.now()}`,a(e?.kind,s));!t&&c.current&&(c.current.innerHTML=i,d(!1))}catch{t||d(!0)}}),()=>{t=!0}},[e?.kind,l,f,s]),(0,i.jsxs)(`section`,{className:`evaluation-structure`+(m?` evaluation-large`:``),"aria-label":`V3 평가 환경 구조도`,children:[(0,i.jsxs)(`div`,{className:`evaluation-actions`,children:[(0,i.jsxs)(`button`,{"aria-expanded":f,onClick:()=>p(!f),children:[(0,i.jsx)(`strong`,{children:`V3 평가 환경 · ①–⑥`}),(0,i.jsx)(`span`,{children:f?`접기 −`:`구조도 보기 +`})]}),(0,i.jsx)(`button`,{className:`evaluation-zoom`,onClick:()=>{p(!0),h(!m)},children:m?`확대 닫기 ×`:`크게 보기 ↗`})]}),f&&(0,i.jsxs)(i.Fragment,{children:[(0,i.jsx)(`div`,{ref:c,className:`evaluation-mermaid`,role:`img`,"aria-label":`과제 파일을 Runner가 Luna에 전달하고 작업 Docker에서 실행한 뒤 검사와 분리된 최종 평가로 이어지는 구조`}),u&&(0,i.jsx)(`p`,{children:`구조도 표시를 불러오지 못했습니다. 아래 Mermaid 원문에서 구조를 확인할 수 있습니다.`}),(0,i.jsx)(`p`,{children:`① 태스크 → ② Runner → ③ Luna → ④ 작업 Docker → ⑤ 제출 → ⑥ 평가. 파란색은 선택한 로그이며, 입력 확인은 매 호출마다 ②→③ 사이에 위치합니다.`}),(0,i.jsxs)(`details`,{children:[(0,i.jsx)(`summary`,{children:`Mermaid 원문`}),(0,i.jsx)(`pre`,{children:a(e?.kind,s)})]})]})]})}export{s as EvaluationStructure};