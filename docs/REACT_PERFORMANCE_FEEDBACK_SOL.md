# Sol low: model substitution only

Open `/trace-dashboard.html?run=react-feedback-f1-sol-low-g001-20261202-r01&view=react`.

Two real trials replace `gpt-6-luna` with `gpt-6.2-sol`. Every other experimental setting matches the previous low/0.001 cohort: ClinTox Level 3, fixed Python operation choices and training seed, validation Macro-F1 target 0.90, classification threshold 0.5, three-attempt progress window, minimum gain 0.001, 10-candidate and 40-call ceilings. The previous proposals for broader exploration, per-label feedback and training changes were not implemented.

| Model | Trial | Candidates/calls | Best validation F1 | Selected candidate | Test F1 | Test AUC | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Luna low | 1 | 4/4 | 0.735915 | 1 | 0.643535 | 0.754587 | 12.937 |
| Luna low | 2 | 7/7 | 0.752582 | 4 | 0.643535 | 0.755762 | 22.062 |
| Sol 6.2 low | 1 | 6/6 | 0.752582 | 3 | 0.643535 | 0.755762 | 22.094 |
| Sol 6.2 low | 2 | 5/5 | 0.752582 | 2 | 0.643535 | 0.755762 | 15.750 |

All four stopped for stagnation and missed the 0.90 goal. Both Sol trials selected combined features and logistic regression. Their submission CSV hashes equal the second Luna low submission. This is evidence of the same final prediction under the fixed interpreter, not an improvement from changing models. Two observations per model do not establish general model rankings.

The first prompts and action schemas match across models; only the model field and the timeout derived from remaining wall time differ. All eleven stored Sol Responses were retrieved. Eleven ordinary assistant Thoughts and nine exact performance-feedback handoffs were verified. No official reasoning summaries were returned, which is distinct from a missing Thought. Eleven validation predictions and two final submissions were independently rescored, and every stop decision was recomputed.

The 1,199 previous artifact files and 257 previous public run objects were preserved. The new total is 259 public runs. The condition selector names the model as well as effort and progress threshold. Sol is an explicit model-override comparison; the original Luna protocol's model binding is not claimed for this cohort. Runtime dependencies, data split and evaluator remain frozen.
