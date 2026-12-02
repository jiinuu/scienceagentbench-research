# Low effort with a 0.001 minimum improvement

Open `/trace-dashboard.html?run=react-feedback-f1-low-g001-20261202-r01&view=react`.

Two actual Luna low, standard, ClinTox Level 3 trials use the same F1 feedback controller and fixed Python operation space as the prior max pilot. The only changed settings are reasoning effort (max to low) and minimum improvement (0.005 to 0.001). The fixed validation Macro-F1 target is 0.90; probability threshold is 0.5. Once at least four candidates exist, stop when `B_t - B_(t-3) < 0.001`. Limits remain 10 candidates, 40 model calls and 1,800 seconds per trial. Test scores are evaluated only after selecting the validation winner.

| Trial | Candidates/calls | Best validation F1 | Selected candidate | Test F1 | Test AUC | Seconds | Stop |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 4/4 | 0.735915 | 1 | 0.643535 | 0.754587 | 12.937 | stagnation; target unmet |
| 2 | 7/7 | 0.752582 | 4 | 0.643535 | 0.755762 | 22.062 | stagnation; target unmet |

Both final improvement windows were zero. These observed paths have no window gain between 0.001 and 0.005, so replaying their measured scores with the previous threshold would stop at the same point. This does not prove equivalence across sampled runs. Effort and threshold changed together; with two observations, no independent causal effect is claimed. The search did not exhaust all recipes. Final test F1 did not improve over the previous max trials.

Eleven candidate CSVs and two final submissions were independently rescored. All decisions and nine exact performance-feedback handoffs were checked. All eleven stored Responses were retrieved; official summaries were returned on one call and remain separate from eleven ordinary assistant Thoughts. The prior 954 artifact files and 255 public run objects were preserved. Two records were added, giving 257 public runs.

The feedback condition selector keeps `low / 0.001` and `max / 0.005` separately accessible. The original reasoning-effort experiment remains a separate study. Verification uses saved records only; no extra model calls are made.

## Why 0.80 is not a stopping-threshold question

The observed test F1 splits into FDA_APPROVED 0.953737 and CT_TOX 0.333333. CT_TOX has 4 true positives, 12 false negatives and 4 false positives on this test split. Its training positive share is 86/1,187 (7.2%). Holding the FDA score fixed, Macro-F1 0.80 requires CT_TOX F1 at least 0.646263. This is a conditional requirement, not an achievable-score claim.

An offline supplementary diagnostic selected each label's decision threshold using validation predictions only, then applied those frozen thresholds to the existing test predictions. Validation Macro-F1 reached 0.754472; test Macro-F1 was 0.638596, below the official fixed-0.5 score. No predictions or official scores were changed. Threshold selection is a separate evaluation protocol and can overfit a small validation sample; see the [scikit-learn threshold tuning guide](https://scikit-learn.org/stable/modules/classification_threshold.html).

The first low run covered only 4 of the current 9 feature/model combinations and stopped before trying combined/logistic, which won in the other run. Suggested next changes are to require initial coverage of distinct combinations before plateau stopping, provide validation per-target F1/precision/recall to the planner, and evaluate class weighting plus training hyperparameters. Keep held-out test feedback out of planning. No further model runs were started for this diagnosis; the configured target remains 0.90.
