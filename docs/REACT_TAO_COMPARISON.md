# Explicit ReAct comparison

The preserved low pair is now also included in the [low-to-max effort sweep](REACT_EFFORT_SWEEP.md). Use the effort selector or score overview to inspect the additional pairs.

Open `/trace-dashboard.html?run=react-tao-20261202-r01&view=react`.

Two actual ClinTox runs use Luna low, standard, Level 3, the existing split, fixed Python operation space and evaluator. The effective limit is 8 model calls per run; the request output limit is 128,000 tokens. Each used 4 calls. The changed protocol explicitly returns `thought` and `action` in ordinary assistant output and includes all previous Thought/Action/actual Observation records in the next input's `trajectory`.

`reactTrace.steps[].thought` is copied from `output_text` JSON's `thought` field. It is never substituted with the provider's reasoning summary. `officialSummary` is separately copied from Responses reasoning items. All 8 Thoughts were returned; provider summaries were returned in 5 of 8 calls. There are 6 verified next-request transfers; the two terminal stages have no next model request.

| Run | Valid | Test Macro-F1 | Test Macro ROC-AUC |
| --- | --- | ---: | ---: |
| 1 | yes | 0.643535 | 0.755762 |
| 2 | yes | 0.643535 | 0.754587 |

All 8 stored Responses were retrieved. No Python error occurred, so recovery was not exercised. The previous 243 public run records are unchanged; the new total is 245. The two older action-only runs remain in the local experiment archive and are not relabeled as explicit ReAct.

The comparison preserves original-language Thoughts, including the Japanese feature-selection explanation in run 2. Source text is not rewritten to improve appearance. The supplied task code is a fixed interpreter selected by the model, rather than model-generated Python. Test scores are computed after the trajectory ends and are never sent back to the agent.

Build with `npm run build`. `scripts/verify-react-tao.cjs` checks recorded relationships and the desktop reading path without model calls. Set `TRACE_PLAYWRIGHT_PATH` to an installed Playwright package, `TRACE_BASE_URL` to the preview or production origin, and optionally `TRACE_PREVIOUS_SNAPSHOT` to the previous saved snapshot. `TRACE_QA_DIR` selects the screenshot/report directory. Default browser channel is Edge; `TRACE_BROWSER_CHANNEL` can select another installed Chromium channel.

The screen provides synchronized stage selection and explicit playback, exact handoff records, full current/next requests, complete responses and execution code/stdout/stderr on demand. Existing deployment protection and other dashboard views are unchanged.
