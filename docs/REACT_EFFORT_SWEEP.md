# ReAct reasoning-effort sweep

Open `/trace-dashboard.html?run=react-tao-20261202-max-r01&view=react&scores=1` for the score table. The selector opens both recorded runs at each effort, with synchronized Thought/Action/Observation steps and exact next-request evidence. The original low URL still works.

The existing two low runs were reused unchanged. Eight additional actual trials ran sequentially: medium, high, xhigh, max, two per effort. The control variable is API `reasoning.effort`. Luna, standard mode, ClinTox Level 3, split, public Thought prompt, cumulative trajectory, fixed operation space, evaluator, local training seed, 8-call effective limit, 128,000-token request limit and 1,800-second trial limit are unchanged. Model sampling is not seeded; different permitted operation choices can produce different scores.

| Effort | Valid | Mean Macro-F1 | Mean Macro ROC-AUC | AUC >= 0.77 | Mean trial seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| low (existing) | 2/2 | 0.643535 | 0.755175 | 0/2 | 13.20 |
| medium | 2/2 | 0.612050 | 0.757260 | 0/2 | 11.56 |
| high | 2/2 | 0.643535 | 0.755762 | 0/2 | 14.68 |
| xhigh | 2/2 | 0.615757 | 0.698534 | 0/2 | 15.09 |
| max | 2/2 | 0.536257 | 0.831516 | 2/2 | 22.78 |

Both max trials selected combined features and Random Forest. Low and high selected logistic regression. At the fixed 0.5 threshold, the first low run detected 4 of 16 CT_TOX positives; max detected 1 of 16. This distinguishes higher ranking AUC from F1 at a fixed threshold. No improvement from threshold tuning was tested. These are two observations per effort in a constrained operation space, not a general ranking or isolated causal effect of reasoning strength.

All ten saved submissions were independently rescored from the CSV files. All forty requested and returned efforts/models/modes match, and stored Responses were retrieved. Forty explicit assistant Thoughts and thirty next-request transfers are present. Provider reasoning summaries remain separate. No Python errors occurred, so recovery was not exercised.

The previous 245 public run objects, including both low records, are unchanged; eight records were added for a total of 253. No fixture results are published. Credential-like values and absolute local paths are excluded from the new exported records.

After `npm run build`, use `scripts/verify-react-efforts.cjs` for data/condition assertions and all five desktop pair selections. The original `verify-react-tao.cjs` continues to verify the low pair. Both accept the existing `TRACE_PLAYWRIGHT_PATH`, `TRACE_BASE_URL`, `TRACE_QA_DIR` and `TRACE_PREVIOUS_SNAPSHOT` environment settings.
