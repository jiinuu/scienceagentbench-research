# Luna low free-code ReAct: Level 1

This cohort changes the input task-card level from Level 3 to Level 1. The actual Level-1 request exposes `input_files` and `output_requirements`; it omits `task_instruction`, `target_column_descriptions` and `domain_knowledge`. The shared Python-generation system instruction and `fit_predict(train_df, query_df)` I/O contract remain identical. “Level 1” describes the task-specific information, not absence of the common execution instructions.

The model is `gpt-6-luna`, low, standard. It writes real Python rather than selecting fixed recipes. The prior free-code worker, train/validation/test split, threshold 0.5 and scoring are reused unchanged. The goal is validation Macro-F1 0.90, with stagnation when best-score gain over three attempts is less than 0.001. Limits remain 10 candidates, 40 calls, 128,000 output tokens/request, 180 seconds/cell and 1,800 seconds/trial. The best validation program is replayed unchanged on test inputs after search; no test feedback is sent to the model.

The parent runner is archived unchanged. A small adapter replaces the whole visible task card and corrects its previously fixed Level-3 summary label. Verification compares actual HTTP request cards, event labels, common system/schema and settings against the Level-3 cohort. Previous source and artifact hashes are checked, and fixed-response fixtures remain separate from actual model trials.

The dashboard displays the actual input level in both the condition selector and run headers. Level-1 and Level-3 records remain separately navigable. Two observations per level do not establish that less or more task information generally improves performance.

## Observed results

| Input | Trial | Candidate/call count | Best validation F1 | Test F1 | Test AUC | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Level 3 | 1 | 4/4 | 0.763593 | 0.591813 | 0.897006 | 138.766 |
| Level 3 | 2 | 7/7 | 0.876608 | 0.698093 | 0.894089 | 931.688 |
| Level 1 | 1 | 8/8 | 0.793710 | 0.754870 | 0.859986 | 798.938 |
| Level 1 | 2 | 8/8 | 0.763986 | 0.783751 | 0.843884 | 905.281 |

Both Level-1 trials stopped for stagnation, selected candidate 5 and missed the 0.90 goal. The observed mean test F1 is 0.7693105, versus 0.644953 for the prior two Level-3 trials. Actual calls differed (16 versus 11) under the same budget ceilings; with only two observations per level this is not an isolated general estimate of hint usefulness.

Sixteen generated-code requests and fourteen exact feedback handoffs were verified. Every actual Level-1 card omits the three hint fields, and its shared system/schema/I/O contract matches Level 3. All sixteen stored Responses were retrieved; official summaries were returned on eight calls. Every candidate prediction and final submission was rescored. The previous 1,691 artifacts and 261 public run objects were preserved, giving 263 public runs.

Five candidates failed: two ValueErrors for feature values, two 180-second timeouts and one worker exit. Each immediate next candidate had changed source and a valid measured result. The worker-exit root cause is not established. A timeout or worker failure can prevent buffered Python stdout from being returned; the viewer marks it unavailable and separately exposes the recorded native worker stderr. It does not label this as an observed empty output or invent missing text.
