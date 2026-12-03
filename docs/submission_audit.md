# Applied AI final submission audit

## Starting point verified

The public repository was cloned at 4df2078 (Add bleed guides and validation tests). The dedicated repository is cdiaz2025CD/bottlewrap-christian-diaz. Earlier commits contain the first prototype and seam overlap. The confirmed original course title in the design reports is BottleWrap Label Planning Assistant; the owner still needs to confirm that exact name for Modules 1–3.

| Requirement | Initial repository | Prepared update |
| --- | --- | --- |
| Runnable original project | Local Node server and measurement UI | Preserved and browser checked |
| Main-workflow AI feature | Missing | Trained specialized intent model integrated through Describe your label |
| Plan, act, check | Missing | Restricted workflow invokes calculator and validates results |
| Reliability | 12 geometry/bleed tests | 24 Node tests, held-out evaluation, browser guardrails |
| README and 2–3 actual runs | One-line README | Setup, architecture, decisions, results, exact commands and full outputs |
| model_card.md | Missing | Model/data/limitations/safeguards plus reflection sections; owner responses pending |
| Mermaid source in diagrams/ | Missing | architecture.mmd |
| Presentation | Missing | Timed 6:30 outline with live demo |
| Portfolio reflection | Missing | Draft for owner review plus repository link |
| Latest changes pushed | Bleed pushed | Final AI package requires owner copy, rerun, commit, and push |

## What the new AI feature qualifies as

The model parameters are fitted from labeled text examples, and its prediction selects whether the main app calculates a proposed template, explains measurements, or asks for clarification/declines. This implements the assignment's specialized-model option. It is wrapped in a constrained plan → act → check workflow. It is not described as an LLM, free-form autonomous agent, or RAG system. Existing geometry tests by themselves did not satisfy the integrated AI requirement.

## Before submission

- Confirm the original Modules 1–3 name and summary in README.md.
- Complete and personalize the three owner-response sections in model_card.md.
- Review the generated code and rerun npm test, npm run evaluate, and npm run demo.
- Try the complete browser proposal/apply/review/export workflow.
- Save actual local outputs if they differ from the prepared evidence.
- Perform and record a paper fit check if possible. No physical-fit pass is claimed here.
- Review docs/presentation_outline.md and personalize docs/portfolio_reflection.md.
- Use Git status to confirm all changed/new files are staged, committed, and pushed.
- Check the public repository contains README.md, model_card.md, diagrams/architecture.mmd, model/data files, scripts, and evidence.
