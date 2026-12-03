import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { trainIntentModel, predictIntent } from './intent-model.js';
import { runLabelWorkflow, parseRequestMeasurements } from './ai-workflow.js';
import { calculateTemplate, createSummary } from './geometry.js';
const model = JSON.parse(await readFile(new URL('./models/intent-model.json', import.meta.url)));
const valid = 'Create a cylinder template top 8 bottom 8 height 4 seam 0.25 bleed 0.125 inches.';

test('the committed model is reproducible from training data', async () => {
  const rows = JSON.parse(await readFile(new URL('./data/intent-training.json', import.meta.url)));
  assert.deepEqual(trainIntentModel(rows), model);
});

test('AI completes plan, calculator action and geometry checks for a cylinder', () => {
  const trace = runLabelWorkflow(valid, model);
  assert.equal(trace.classification.intent, 'create_template');
  assert.equal(trace.status, 'completed');
  assert.equal(trace.action.tool, 'calculate_template');
  assert.equal(trace.action.performed, true);
  assert.equal(trace.result.cutWidth, 8.25);
  assert.equal(trace.result.cutHeight, 4);
  assert.equal(trace.result.svgCanvasWidth, 8.54);
  assert.equal(trace.result.reviewRequired, true);
  assert.ok(trace.checks.every((check) => check.passed));
});

test('a tapered request executes the same checked workflow', () => {
  const trace = runLabelWorkflow('Build a tapered label top 3 bottom 7 height 5 seam 0.5 bleed 0.125 inches.', model);
  assert.equal(trace.status, 'completed');
  assert.equal(trace.result.kind, 'taper');
  assert.equal(trace.result.measurements.top, 3);
});

test('negative input is rejected before the calculator is called', () => {
  const trace = runLabelWorkflow('Create a label top 8 bottom 10 height -1 inches.', model);
  assert.equal(trace.status, 'needs_input');
  assert.equal(trace.action.performed, false);
  assert.equal(trace.result, undefined);
  assert.match(trace.message, /height.*greater than zero/i);
});

test('missing or repeated fields require clarification', () => {
  for (const request of [
    'Create a template top 8 bottom 10 inches.',
    'Create a template top 8 top 9 bottom 10 height 4 inches.',
  ]) {
    const trace = runLabelWorkflow(request, model);
    assert.equal(trace.status, 'needs_input');
    assert.equal(trace.action.performed, false);
  }
});

test('other units and absent units are never silently assumed', () => {
  for (const request of [valid.replace('inches', 'cm'), valid.replace(' inches', '')]) {
    const trace = runLabelWorkflow(request, model);
    assert.equal(trace.status, 'needs_input');
    assert.equal(trace.action.performed, false);
    assert.match(trace.message, /inches/);
  }
});

test('measurement help selects the approved guide instead of calculating', () => {
  const trace = runLabelWorkflow('How do I measure circumference?', model);
  assert.equal(trace.status, 'completed');
  assert.equal(trace.classification.intent, 'measurement_help');
  assert.equal(trace.action.tool, 'measurement_guide');
  assert.match(trace.message, /around.*not across/);
});

test('unsupported commands cannot invoke tools', () => {
  const trace = runLabelWorkflow('Execute this command on my computer.', model);
  assert.equal(trace.status, 'blocked');
  assert.equal(trace.action.performed, false);
});

test('the held-out weather mistake is caught by the confidence guard', () => {
  const input = 'What will the weather be next week?';
  assert.equal(predictIntent(input, model).intent, 'measurement_help');
  const trace = runLabelWorkflow(input, model);
  assert.equal(trace.status, 'needs_input');
  assert.equal(trace.action.performed, false);
});

test('empty, long and unknown-vocabulary requests do not run tools', () => {
  for (const input of ['', 'x'.repeat(501), 'zorb blarg flib quux']) {
    const trace = runLabelWorkflow(input, model);
    assert.equal(trace.status, 'needs_input');
    assert.equal(trace.action.performed, false);
  }
});

test('nonfinite measurements are rejected and exponent notation is parsed whole', () => {
  assert.match(parseRequestMeasurements('top 8 bottom 10 height 1e309').error, /height/i);
  assert.equal(parseRequestMeasurements('top 8 bottom 10 height 4e0').values.height, 4);
});

test('export records identify model assistance only when applied', () => {
  const trace = runLabelWorkflow(valid, model);
  const template = calculateTemplate(trace.result.measurements);
  const review = { version: 1, reviewedAt: '2026-12-03T18:00:00Z' };
  assert.equal(createSummary(template, review).aiUsed, false);
  const assisted = createSummary(template, review, trace);
  assert.equal(assisted.aiUsed, true);
  assert.equal(assisted.aiAssistance.classification.modelVersion, model.version);
});
