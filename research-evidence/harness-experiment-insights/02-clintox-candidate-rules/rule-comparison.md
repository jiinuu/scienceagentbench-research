# ClinTox 개선안 · 부모 하네스 비교

각 하네스는 입력 4레벨 × low standard·pro × 10회로 80건입니다. 전체 평균은 실행 실패를 0으로 넣고, 유효 제출 수를 함께 표시합니다.

| 개선안 | 부모 | 유효 제출 | 부모 F1 | 개선안 F1 | 변화 |
| --- | --- | ---: | ---: | ---: | ---: |
| f1_validation_rerank | react | 80/80 | 0.5847 | 0.6435 | +0.0588 |
| f1_distinct_refinement | checkpoint | 80/80 | 0.6098 | 0.6428 | +0.0330 |
| f1_label_select | checkpoint_balanced | 80/80 | 0.6435 | 0.6435 | +0.0000 |

부모 결과를 관찰한 뒤 같은 테스트 분할을 재사용한 후속 비교입니다.

240건 조건별 비교표와 트레이스 · [트레이스 감사](rule-change-trace-audit.json) · [1차 분석](first-study-analysis.md)

## 레벨·모드별 공식 Macro-F1

| 개선안 | 입력 | 모드 | 부모 F1 | 개선안 F1 | 변화 | 유효 제출 |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| f1_validation_rerank | level_1 | standard | 0.5880 | 0.6435 | +0.0555 | 10/10 |
| f1_validation_rerank | level_1 | pro | 0.5721 | 0.6435 | +0.0714 | 10/10 |
| f1_validation_rerank | level_2a | standard | 0.5817 | 0.6435 | +0.0618 | 10/10 |
| f1_validation_rerank | level_2a | pro | 0.5884 | 0.6435 | +0.0551 | 10/10 |
| f1_validation_rerank | level_2b | standard | 0.5817 | 0.6435 | +0.0618 | 10/10 |
| f1_validation_rerank | level_2b | pro | 0.5943 | 0.6435 | +0.0492 | 10/10 |
| f1_validation_rerank | level_3 | standard | 0.5669 | 0.6435 | +0.0766 | 10/10 |
| f1_validation_rerank | level_3 | pro | 0.6047 | 0.6435 | +0.0389 | 10/10 |
| f1_distinct_refinement | level_1 | standard | 0.5980 | 0.6380 | +0.0400 | 10/10 |
| f1_distinct_refinement | level_1 | pro | 0.5972 | 0.6435 | +0.0463 | 10/10 |
| f1_distinct_refinement | level_2a | standard | 0.6135 | 0.6435 | +0.0300 | 10/10 |
| f1_distinct_refinement | level_2a | pro | 0.6102 | 0.6435 | +0.0333 | 10/10 |
| f1_distinct_refinement | level_2b | standard | 0.6035 | 0.6435 | +0.0400 | 10/10 |
| f1_distinct_refinement | level_2b | pro | 0.6091 | 0.6435 | +0.0344 | 10/10 |
| f1_distinct_refinement | level_3 | standard | 0.6202 | 0.6435 | +0.0233 | 10/10 |
| f1_distinct_refinement | level_3 | pro | 0.6269 | 0.6435 | +0.0167 | 10/10 |
| f1_label_select | level_1 | standard | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_1 | pro | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_2a | standard | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_2a | pro | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_2b | standard | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_2b | pro | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_3 | standard | 0.6435 | 0.6435 | +0.0000 | 10/10 |
| f1_label_select | level_3 | pro | 0.6435 | 0.6435 | +0.0000 | 10/10 |

## 실행 비용과 라벨별 점수

라벨별 F1은 유효 제출의 평균입니다. 호출·출력 토큰은 전체 시도 평균입니다.

| 개선안 | FDA 승인 F1 | 독성 F1 | Macro ROC-AUC | 평균 호출 | 평균 출력 토큰 |
| --- | ---: | ---: | ---: | ---: | ---: |
| f1_validation_rerank | 0.9537 | 0.3333 | 0.7482 → 0.7555 | 4.00 → 4.00 | 788 → 793 |
| f1_distinct_refinement | 0.9537 | 0.3319 | 0.6921 → 0.7542 | 5.00 → 5.00 | 1800 → 1942 |
| f1_label_select | 0.9537 | 0.3333 | 0.7556 → 0.6906 | 5.00 → 5.00 | 1337 → 1342 |

## 트레이스에서 확인한 변경

- **f1_validation_rerank** 적용 80/80건, 기존 후보 대신 로컬에서 검증한 학습기를 선택 52건. 대표 사례 [level_3-standard-f1_validation_rerank-r01-a1](selection-example.jsonl).
- **f1_distinct_refinement** 적용 80/80건, 같은 블록에서 새 후보를 만들 수 없어 탐색 범위를 확장 0건. 중복 후보 0/400개. 대표 사례 level_2b-standard-f1_distinct_refinement-r01-a1.
- **f1_label_select** 적용 80/80건, FDA 승인·독성에 서로 다른 레시피를 선택 80건. 대표 사례 level_2a-standard-f1_label_select-r01-a1.

## 저장 응답과 피드백

| 배치 | 모드 | API 응답 | 추론 요약 포함 | 피드백 포함 요청 | 로컬 트레이스 검사 |
| --- | --- | ---: | ---: | ---: | ---: |
| 1차 | standard | 2109 | 757 | 1395 | 520/520 |
| 1차 | pro | 2120 | 775 | 1400 | 520/520 |
| 개선안 | standard | 560 | 214 | 440 | 120/120 |
| 개선안 | pro | 560 | 240 | 440 | 120/120 |

## 제출 실패 사례

| 배치 | 실행 ID | 종료 원인 | 중단 단계 | 개발셋에서 검증한 후보 |
| --- | --- | --- | --- | ---: |
| 1차 | level_2a-standard-checkpoint_unique-r08-a1 | HTTP 500 | revise | 1 |
| 1차 | level_2a-standard-agentless-r08-a1 | HTTP 500 | initial | 0 |
| 1차 | level_1-standard-checkpoint_probe-r08-a1 | HTTP 500 | revise | 3 |
