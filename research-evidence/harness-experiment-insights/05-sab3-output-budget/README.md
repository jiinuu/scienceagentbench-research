# ScienceAgentBench #3 · 출력 상한

8,000토큰과 32,000토큰에서 동일 추론 강도의 6쌍을 비교합니다.
low 2회는 8,000토큰 표에 재사용한 이전 기록입니다.

[다섯 실험 보고서로 돌아가기](../README.md)

## 결과와 대표 기록

- [8k-manifest.json](8k-manifest.json)
- [8,000토큰 결과 CSV](8k-results.csv)
- [8k-comparison.md](8k-comparison.md)
- [8k-trace-comparison.json](8k-trace-comparison.json)
- [32k-manifest.json](32k-manifest.json)
- [32,000토큰 결과 CSV](32k-results.csv)
- [32k-comparison.md](32k-comparison.md)
- [32k-trace-comparison.json](32k-trace-comparison.json)
- [32,000토큰 구조 파싱 로그](32k-parser-case.jsonl)
- [low-reference-manifest.json](low-reference-manifest.json)
- [low-reference-trace.jsonl](low-reference-trace.jsonl)

## 회차별 실행 기록

[실행 파일 88개 다운로드](execution-evidence.zip)

압축 안에서 원래 디렉터리 구조를 유지했습니다.
같은 실험 안에서 회차 ID로 결과와 이벤트를 찾을 수 있습니다.
시각·오류 유형·재시도·점수·토큰 메타데이터를 담았습니다.
인증 정보, API 본문, 정답·행별 예측과 로컬 경로는 가렸습니다.
표준 오류는 오류 유형과 추적에 필요한 줄을 담았습니다.
압축 안의 provenance.csv에서 파일별 원본·게시 해시를 확인할 수 있습니다.
