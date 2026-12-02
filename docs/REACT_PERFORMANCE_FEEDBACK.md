# ReAct planning with measured F1 feedback

Open `/trace-dashboard.html?run=react-feedback-f1-20261202-r01&view=react`.

Two actual pilots use Luna max, standard, ClinTox Level 3 and the existing fixed Python operation space. Each model call proposes a complete recipe with a public Thought, which the interpreter executes. Actual development F1 and the best recipe are sent to the next planning request. Provider reasoning summaries remain separate from the assistant's Thought.

The user-specified target is Macro-F1 0.90. Search uses validation Macro-F1 at probability threshold 0.5; test F1 is measured only after search and never appears in model-visible feedback. AUC is secondary. Define best validation score `B_t = max(s_1,...,s_t)`. Once `t >= 4`, stop for stagnation if `B_t - B_(t-3) < 0.005`. Stop on validation goal achievement or resource limits as well. At any stop, retain the best valid validation candidate. Validation target achievement, valid submission and final test target achievement are separate states.

| Pilot | Candidates / calls | Best validation F1 | Selected candidate | Test F1 | Test AUC | Stop |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 7 / 7 | 0.752582 | 4 | 0.643535 | 0.755762 | stagnation; F1 target unmet |
| 2 | 6 / 6 | 0.752582 | 3 | 0.643535 | 0.755762 | stagnation; F1 target unmet |

Pilot 1 continued at candidate 4 because best-score improvement over its three-candidate window was 0.016667. Candidates 5–7 did not improve on candidate 4, so it stopped at 7. Pilot 2 stopped after three candidates without improvement on candidate 3. Both selected combined features and logistic regression. No claim is made that the target is impossible or that the full operation space was exhausted.

The pilot changes the optimization goal (AUC to F1), model-action granularity (four per-stage calls to one full-recipe call), feedback, candidate budget and selection policy. It is a mechanism pilot, not an isolated causal estimate of the feedback loop's performance benefit. Limits were fixed before the run: 10 candidates, 40 model calls, 128,000 output tokens/request and 1,800 seconds/trial. The local training seed is fixed; model sampling is not seeded.

Thirteen candidate scores and the two final submissions were independently rescored. All stopping decisions were recomputed. Thirteen stored Responses and eleven exact performance-feedback handoffs were verified. The previous 253 public run objects were preserved; two records were added, for a total of 255. No synthetic responses were published. Pure stopping-rule tests and an offline fixed-response fixture are separate from the live trials.

After `npm run build`, `scripts/verify-react-performance.cjs` verifies the saved decisions and desktop flow without model calls. Existing low-pair and reasoning-effort verification scripts remain applicable to their own cohorts. The screen pins current F1, best F1 and the window improvement above the detailed evidence; the 7/6 candidate counts remain distinct.
