# BottleWrap presentation outline

Target duration is 6 minutes 30 seconds. Use the running app and the text evidence in the repository.

| Time | Topic | What to show and explain |
| --- | --- | --- |
| 0:00–0:40 | Problem and original project | BottleWrap Label Planning Assistant helps a maker turn round-bottle measurements into a printable label guide. The original version handled measurements and geometry. Explain how incorrect dimensions can cause wasted label material. |
| 0:40–1:25 | Architecture and AI addition | Show diagrams/architecture.mmd. A naive Bayes model trained on labeled requests selects a supported task. Code parses explicit values, invokes geometry, checks the result, and requires human review. Identify the model artifact and training data. |
| 1:25–2:35 | Successful cylinder demo | In the app use: Create a cylinder template top 8 bottom 8 height 4 seam 0.25 bleed 0.125 inches. Click Prepare with AI. Open Plan, action and checks. Show the class, calculator action, and all checks. Explain 8.25 × 4 cut bounds and the 8.54 × 4.29 SVG canvas. Apply values, inspect red bleed and black cut, confirm review, and download SVG plus record. |
| 2:35–3:20 | Taper demo | Use: Build a tapered label top 3 bottom 7 height 5 seam 0.5 bleed 0.125 inches. Show the curved shape and seam tab. Explain that its flattened bounding height differs from the bottle's vertical height. |
| 3:20–4:10 | Reliability demo | Use: Create a label top 8 bottom 10 height -1 inches. Show needs_input, valid_measurements false, action performed false, and no application to the form. Show that editing bleed resets review. |
| 4:10–5:10 | Evaluation and design choices | Run npm test: 24 tests. Run npm run evaluate: 17/18 raw intent predictions correct on a small synthetic set. Show the weather misclassification and the confidence guard that refuses to act. Explain that high model confidence cannot establish numeric validity. The model routes tasks; deterministic code owns geometry. |
| 5:10–6:00 | Limitations and reflection | Discuss English training data, limited phrasing, explicit inches, conservative field parsing, uncalibrated confidence, one-section geometry, paper fit still needing validation, and large seam intersection cases. Use the completed personal reflection from model_card.md. |
| 6:00–6:30 | Portfolio and next work | Show the public repository link and README run evidence. Describe future broader user testing, more diverse training phrases, physical paper proofs, and validation of extreme geometry. |

## Demo preparation

1. Run npm start and keep that terminal open.
2. Open http://localhost:5173 and refresh.
3. In another terminal run npm test and npm run evaluate.
4. Keep evidence/demo-runs.json available if a live interaction is interrupted.
5. Confirm all files are committed and pushed before submitting the repository URL.

A recorded walkthrough is optional in the supplied Applied AI assignment. Complete any separate course presentation requirement using this outline.
