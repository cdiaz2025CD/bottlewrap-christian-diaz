# BottleWrap intent model and responsible AI reflection

## Model and intended use

Project owner: Christian Diaz. Model version: intent-nb-1. Workflow version: label-workflow-1.

This is a specialized multinomial naive Bayes text classifier implemented in JavaScript with Laplace smoothing (alpha 1). It learns token likelihoods and class priors from 54 labeled examples. Its three intents are create_template, measurement_help, and out_of_scope. The fitted parameters are committed in models/intent-model.json. Run npm run train to reproduce them.

The model chooses a restricted workflow in the main application. A create request leads to parsing labeled measurements, checking units and values, invoking geometry, checking the output, and proposing values for human review. A help request selects a fixed measurement guide. A low-confidence or unsupported request cannot change the form. This classifier does not generate free-form model answers or compute template coordinates.

## Training data and evaluation

The training and held-out fixtures were written with AI assistance for this project. They are synthetic English requests and contain no customer records. The 54 training rows and 18 held-out rows are stored separately under data/. The held-out examples were not included in fitting. Both sets were authored during the same development session and share domain vocabulary, which limits the evaluation's independence.

The recorded run correctly classified 17 of 18 held-out examples (94.44% raw accuracy). See evidence/intent-evaluation.json for every input, label, prediction, and score. The one mistake was a weather question classified as measurement_help with confidence 0.556268. The workflow's 0.7 threshold stops that request and asks for clarification. Vocabulary coverage must also be at least 0.35.

The Node suite has 24 passing tests. Browser checks exercised model proposal, manual application, review before export, provenance in the downloaded record, invalid request handling, missing-model fallback, and bleed behavior. These results were generated in the preparation environment. The project owner should rerun them on the submission machine.

## Limitations and bias

The vocabulary favors the short English phrases used in the fixtures. Other languages, spelling mistakes, dialects, novel wording, and uncommon requests may be declined or misclassified. No fairness evaluation across language or demographic groups has been conducted.

Naive Bayes assumes conditional token independence. Its normalized confidence is not calibrated and can be high for an invalid request. Classification identifies a task, not whether numbers are safe. Numeric fields are extracted by a separate deterministic parser and checked by the calculator.

The parser requires explicit top, bottom, height, and the word inches. Seam and bleed default to zero if omitted. It does not infer absent measurements, convert other units, or understand arbitrary instructions. Duplicate numeric values for a field require clarification. Unsupported text can still receive an incorrect class.

Geometry covers one round straight or uniformly tapered section. A digital outline does not certify fit. Printer scaling, material thickness, stretch, and adhesive behavior need physical testing. Extremely small taper angles are rejected. Very large seam tabs, intersections at extreme geometries, irregular bottles, and a continuous shoulder/body label require further validation. No production-fit result or timing benchmark is claimed.

The bleed guide is an exterior red vector band using round SVG strokes and a white cut fill. It is not a separate editable offset polygon. Artwork is placed in external design software.

## Possible misuse and safeguards

A person could treat the calculated shape or model confidence as approval for production. The interface requires human review of the current candidate, clears review after edits, and asks for a paper proof. The assistant has no shell, network-service, file-deletion, payment, printing, or production-approval tools. Its action choices are limited to measurement instructions and the local template calculator.

Missing or invalid values, nonfinite numbers, missing units, unsupported units, and duplicate field values are stopped before calculation. After calculation the workflow checks finite bounds, geometric consistency, and script-free SVG content. A missing model leaves the manual form available. Trace output is rendered as text. Applied AI assistance is recorded in the measurement export without storing the full request.

All calculations and inference run locally in the browser. Inputs and traces stay in memory unless the user downloads a record. Use authorized measurements and avoid putting personal information in requests or published evidence.

## What surprised me during testing

I was surprised by how well the system handled different bottle measurements and label preferences in the cases I tested. It worked with straight and tapered sections and adjusted the template when I changed the size, seam overlap, or bleed. I also liked that it stopped invalid measurements and asked for a correction. It still supports a limited range of requests, so I need more testing before saying it can handle every situation.

## Collaboration with AI

ChatGPT helped draft documentation, explain geometry, and generate the initial application, tests, bleed implementation, specialized intent model, and workflow. Christian Diaz entered and tested the earlier files, confirmed the manual browser checks, and committed those increments. The final AI update and supporting evidence were prepared with AI assistance and require the owner's review and local rerun.

## One AI suggestion I accepted

I accepted the suggestion to require another review whenever a measurement changes. A change can affect the template’s shape or size, so the previous review should no longer apply. I tested this by reviewing a template and then changing a measurement. The checkbox cleared and the download buttons became disabled until I reviewed it again.

Owner confirmation needed: confirm this example reflects your decision, or replace it with a suggestion you personally accepted.

## One AI suggestion I rejected or revised

I rejected the suggestion to fork an existing BottleWrap repository because I wanted to build my own version and understand how it worked. I created a separate repository and developed the project step by step with AI assistance.

## Remaining validation

Complete the owner's first-person reflection and confirm the original Modules 1–3 project name. Rerun the AI update locally, collect a physical paper proof if possible, review export scale in a vector editor, and document any failures. Confirm the final code and documents are pushed to the public repository. Missing evidence should remain explicit in the submission.
