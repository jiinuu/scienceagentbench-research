# ReAct with real Python generation

The previous ReAct cohorts selected predefined operations. This cohort instead asks Luna low to produce an unrestricted Python source string, then executes it, returns actual observations and validation F1, and asks for a revised program. The action schema has no algorithm or feature enums. A `fit_predict(train_df, query_df)` I/O contract supports arbitrary installed Python implementations; observed generated programs include SVMs, ensembles, MACCS features and cross-validation.

The model remains `gpt-6-luna`, low, standard, ClinTox Level 3. The validation Macro-F1 target stays 0.90; once four attempts exist, stop if the best score gained less than 0.001 over three attempts. Limits remain 10 candidates, 40 model calls, 128,000 output tokens/request, 180 seconds/cell and 1,800 seconds/trial. F1 uses a 0.5 probability threshold for the two binary targets.

The model-written source defines preprocessing, features, training and prediction. A visible adapter calls the function with labeled training data and an unlabeled query and writes its returned predictions. Each candidate starts in a fresh Python worker; stdout, stderr and the exact model-written source are recorded. The entire executed adapter is available as a separate detail. No predefined model pipeline is substituted for the generated code.

Validation labels are kept in the controller and never copied into the worker's input files. The validation prediction is scored outside the code worker. Only after search stops is the best validation program replayed on test inputs; its code is unchanged and no final test feedback is sent to the model. The inherited Datawise worker enforces a Python file-access audit and disables network/process launch in cells; this is not an OS/VM security sandbox.

Local verification independently rescores each saved candidate and final submission, compares model output against executed source and captured adapter, checks every feedback handoff, verifies query inputs have no target columns, and checks stored Responses by retrieval. A separate offline fixture tests a denied private-label read followed by a successful corrected program. Fixture results are never published as model results.

The dashboard labels this cohort “Python directly written” and retains the older fixed-operation cohorts under their own settings. Candidate code execution and the selected program's final test replay are separate panels. ReAct Thought remains ordinary assistant output; OpenAI official summaries are displayed separately when returned. Two observations are a mechanism pilot, not a general model or harness ranking.

## Observed results

| Trial | Candidate programs | Best validation F1 | Selected program | Test F1 | Test AUC | Seconds | Stop |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 4 | 0.763593 | 1 | 0.591813 | 0.897006 | 138.766 | stagnation |
| 2 | 7 | 0.876608 | 4 | 0.698093 | 0.894089 | 931.688 | stagnation |

Neither trial reached the 0.90 validation or test goal. Eleven candidate programs, nine exact feedback handoffs and two unchanged-code test replays were verified. All eleven stored Responses were retrieved; official summaries were returned on five calls. No real candidate failed in this cohort; error recovery was checked only in the separate offline fixture. The prior 1,444 artifact files and 259 public run objects were preserved, giving 261 public runs.

The previous fixed-operation Luna low trials both had test F1 0.643535. The new free-code mean is 0.644953, with one lower and one higher result. This small pilot establishes actual code generation and execution; it does not demonstrate a general performance improvement. The 0.876608 result is validation F1 and must not be labeled test F1.

The public projection masks local paths while retaining warning lines and exact structural correspondence between a step and the subsequent request. This projection was corrected and tested offline without repeating model calls. Raw local artifacts remain unchanged.
