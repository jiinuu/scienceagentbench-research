# ClinTox 독립 반복 실험

모델 `gpt-6-luna` · 입력 레벨 1·2a·2b·3 · `none`·`low` · `standard`·`pro` · 조건당 20회.
요청당 최대 출력은 양쪽 128,000토큰. Baseline 1회, DatawiseAgent 최대 40회 호출.

집계 640/640건 · 배치 상태 `finished`.
표의 분모는 집계를 마친 실행 수이며, 진행 열에 전체 예정 수를 표시함.

**주 평가** · 전체 실행 중 유효 제출 및 Macro ROC-AUC ≥ 0.77를 충족한 비율. 두 타깃 ROC-AUC를 같은 비중으로 평균함.
**함께 볼 지표** · 유효 제출률, 유효 제출의 연속 점수와 표준편차, 실패 호출까지 포함한 관측 토큰·호출 수·벽시계 시간.
**예측 진단** · CT_TOX 양성 AP와 FDA 미승인 AP, 타깃별 AUC, 기존 양성 F1@0.5의 두 타깃 평균.
고정 테스트셋의 AP 무정보 기준은 독성 16/149 및 미승인 12/149임.
같은 ClinTox 분할에서 반복하므로 구간과 표준편차는 이 과제의 실행 간 변동을 나타냄.
[ScienceAgentBench §2.3 및 표 1](https://arxiv.org/html/2410.05080v2#S2.T1) · [AP 계산 방식](https://scikit-learn.org/stable/modules/generated/sklearn.metrics.average_precision_score.html)

| 하네스 | 진행 | 유효 제출 | 기준 달성 | AUC 평균 ± SD | F1 평균 | 독성 AP | 미승인 AP | 호출 수 | 관측 토큰 | 사용량 미측정 호출 | 중앙 시간(초) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Baseline | 320/320 | 169/320 | 151/320 | 0.845 ± 0.119 | 0.604 | 0.527 | 0.510 | 320 | 1,334,030 | 107 | 27.0 |
| DatawiseAgent | 320/320 | 204/320 | 203/320 | 0.899 ± 0.033 | 0.670 | 0.585 | 0.569 | 1437 | 7,658,845 | 116 | 74.3 |

DatawiseAgent의 기준 달성률 차이는 Baseline 대비 +16.25%p임.

## 조건별 결과

기준 달성 옆 괄호는 조건 내 Wilson 95% 구간. AUC와 F1 평균은 유효 제출에서 계산함.

| 레벨 | 강도 | 모드 | 하네스 | 진행 | 유효 제출 | 기준 달성 (95% 구간) | AUC 평균 ± SD | F1 평균 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | none | standard | Baseline | 20/20 | 7 | 6/20 (15%–52%) | 0.844 ± 0.186 | 0.712 |
| 1 | none | standard | DatawiseAgent | 20/20 | 8 | 8/20 (22%–61%) | 0.907 ± 0.019 | 0.653 |
| 1 | none | pro | Baseline | 20/20 | 3 | 3/20 (5%–36%) | 0.818 ± 0.059 | 0.659 |
| 1 | none | pro | DatawiseAgent | 20/20 | 3 | 3/20 (5%–36%) | 0.922 ± 0.019 | 0.675 |
| 1 | low | standard | Baseline | 20/20 | 15 | 13/20 (43%–82%) | 0.836 ± 0.139 | 0.609 |
| 1 | low | standard | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.897 ± 0.023 | 0.670 |
| 1 | low | pro | Baseline | 20/20 | 17 | 16/20 (58%–92%) | 0.852 ± 0.097 | 0.566 |
| 1 | low | pro | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.906 ± 0.025 | 0.647 |
| 2a | none | standard | Baseline | 20/20 | 6 | 6/20 (15%–52%) | 0.916 ± 0.088 | 0.753 |
| 2a | none | standard | DatawiseAgent | 20/20 | 8 | 8/20 (22%–61%) | 0.901 ± 0.011 | 0.724 |
| 2a | none | pro | Baseline | 20/20 | 3 | 3/20 (5%–36%) | 0.955 ± 0.063 | 0.823 |
| 2a | none | pro | DatawiseAgent | 20/20 | 5 | 5/20 (11%–47%) | 0.887 ± 0.079 | 0.736 |
| 2a | low | standard | Baseline | 20/20 | 15 | 15/20 (53%–89%) | 0.878 ± 0.021 | 0.588 |
| 2a | low | standard | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.901 ± 0.022 | 0.649 |
| 2a | low | pro | Baseline | 20/20 | 17 | 15/20 (53%–89%) | 0.834 ± 0.128 | 0.580 |
| 2a | low | pro | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.896 ± 0.022 | 0.672 |
| 2b | none | standard | Baseline | 20/20 | 7 | 6/20 (15%–52%) | 0.827 ± 0.156 | 0.666 |
| 2b | none | standard | DatawiseAgent | 20/20 | 7 | 7/20 (18%–57%) | 0.905 ± 0.026 | 0.653 |
| 2b | none | pro | Baseline | 20/20 | 8 | 7/20 (18%–57%) | 0.837 ± 0.075 | 0.643 |
| 2b | none | pro | DatawiseAgent | 20/20 | 4 | 3/20 (5%–36%) | 0.838 ± 0.119 | 0.657 |
| 2b | low | standard | Baseline | 20/20 | 17 | 16/20 (58%–92%) | 0.860 ± 0.098 | 0.574 |
| 2b | low | standard | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.914 ± 0.019 | 0.680 |
| 2b | low | pro | Baseline | 20/20 | 15 | 15/20 (53%–89%) | 0.874 ± 0.040 | 0.590 |
| 2b | low | pro | DatawiseAgent | 20/20 | 19 | 19/20 (76%–99%) | 0.900 ± 0.029 | 0.673 |
| 3 | none | standard | Baseline | 20/20 | 5 | 4/20 (8%–42%) | 0.774 ± 0.160 | 0.640 |
| 3 | none | standard | DatawiseAgent | 20/20 | 6 | 6/20 (15%–52%) | 0.865 ± 0.054 | 0.616 |
| 3 | none | pro | Baseline | 20/20 | 4 | 3/20 (5%–36%) | 0.849 ± 0.091 | 0.614 |
| 3 | none | pro | DatawiseAgent | 20/20 | 4 | 4/20 (8%–42%) | 0.880 ± 0.031 | 0.636 |
| 3 | low | standard | Baseline | 20/20 | 15 | 11/20 (34%–74%) | 0.783 ± 0.178 | 0.557 |
| 3 | low | standard | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.902 ± 0.024 | 0.688 |
| 3 | low | pro | Baseline | 20/20 | 15 | 12/20 (39%–78%) | 0.828 ± 0.143 | 0.556 |
| 3 | low | pro | DatawiseAgent | 20/20 | 20 | 20/20 (84%–100%) | 0.891 ± 0.029 | 0.680 |

## 최종 미완료 사유

| 하네스 | 종료 신호 | 건수 |
| --- | --- | --- |
| Baseline | model_call_failed | 107 |
| Baseline | program_execution_failed | 44 |
| DatawiseAgent | APITimeoutError (HTTP None) | 111 |
| DatawiseAgent | invalid_prompt | 5 |

## 실행 오류 복구

DatawiseAgent 실행 셀 실패 43건 중 30건에서 수정 코드를 검증했고, 그중 26건이 유효 제출까지 완료함.
호출별 출력·오류·수정은 각 실행의 `logs/trajectory.json`에서 확인할 수 있음.
[실행별 CSV](results.csv) · [배치 기록](manifest.json)
