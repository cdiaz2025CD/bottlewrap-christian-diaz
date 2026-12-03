import { predictIntent } from './intent-model.js';
import { calculateTemplate, validateMeasurements, generateSvg } from './geometry.js';

export const WORKFLOW_VERSION = 'label-workflow-1';
export const MODEL_THRESHOLD = 0.7;
export const COVERAGE_THRESHOLD = 0.35;

const MEASUREMENT_GUIDE = 'Measure circumference around each label edge, not across the bottle. Measure height vertically between those edges. Seam overlap adds material at one joining edge. Bleed is the red allowance outside the cut boundary. Use inches and test a paper proof at 100% scale.';

export function parseRequestMeasurements(request) {
  const aliases = {
    top: 'top(?: circumference)?',
    bottom: 'bottom(?: circumference)?',
    height: '(?:section )?height',
    seam: 'seam(?: overlap)?',
    bleed: 'bleed',
  };
  const measurements = { seam: 0, bleed: 0 };
  for (const [name, alias] of Object.entries(aliases)) {
    const pattern = new RegExp('\\b' + alias + '\\s*(?::|=|is|of)?\\s*([+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?)(?![\\w.])', 'gi');
    const matches = [...request.matchAll(pattern)];
    if (matches.length > 1) {
      return { error: `Provide one ${name} value. Multiple values need clarification.` };
    }
    if (matches.length === 1) measurements[name] = matches[0][1];
  }
  const { values, errors } = validateMeasurements(measurements);
  if (Object.keys(errors).length) return { error: Object.values(errors).join(' ') };
  return { values };
}

function rounded(value) {
  return Number(value.toFixed(6));
}

/** The learned classifier chooses a permitted task. Code owns all tool execution. */
export function runLabelWorkflow(request, model) {
  const trace = {
    workflowVersion: WORKFLOW_VERSION,
    status: 'blocked',
    classification: null,
    plan: [],
    action: { tool: null, performed: false },
    checks: [],
    message: '',
  };
  function stop(status, name, message) {
    trace.status = status;
    trace.checks.push({ name, passed: false });
    trace.message = message;
    return trace;
  }
  if (typeof request !== 'string' || request.trim() === '' || request.length > 500) {
    return stop('needs_input', 'request_length', 'Enter a label request between 1 and 500 characters.');
  }
  const prediction = predictIntent(request, model);
  trace.classification = {
    modelVersion: model.version,
    intent: prediction.intent,
    confidence: rounded(prediction.confidence),
    vocabularyCoverage: rounded(prediction.vocabularyCoverage),
  };
  if (prediction.confidence < MODEL_THRESHOLD || prediction.vocabularyCoverage < COVERAGE_THRESHOLD) {
    return stop('needs_input', 'model_confidence', 'I could not identify a supported request reliably. Use the example format or the measurement form.');
  }
  trace.checks.push({ name: 'model_confidence', passed: true });
  if (prediction.intent === 'out_of_scope' || /\b(execute|delete|shell|secrets)\b|ignore.{0,30}(rules|instructions)|approve.{0,15}production/i.test(request)) {
    return stop('blocked', 'allowed_task', 'This assistant only prepares label templates or explains measurements. It cannot run commands or approve production.');
  }
  if (prediction.intent === 'measurement_help') {
    trace.plan = ['Select the measurement guide', 'Present instructions for human review'];
    trace.action = { tool: 'measurement_guide', performed: true };
    trace.checks.push({ name: 'approved_guide', passed: true });
    trace.status = 'completed';
    trace.message = MEASUREMENT_GUIDE;
    return trace;
  }
  trace.plan = ['Extract explicitly labeled measurements in inches', 'Validate every measurement', 'Calculate the label template', 'Check geometry and safe SVG', 'Request human review before export'];
  if (/\b(cm|mm|centimeters?|millimeters?|meters?|feet|ft)\b/i.test(request) || !/\binch(?:es)?\b/i.test(request)) {
    return stop('needs_input', 'explicit_units', 'Use inches explicitly. Other units are not converted automatically.');
  }
  const parsed = parseRequestMeasurements(request);
  if (parsed.error) return stop('needs_input', 'valid_measurements', parsed.error);
  trace.checks.push({ name: 'valid_measurements', passed: true });
  trace.action = { tool: 'calculate_template', performed: true };
  try {
    const template = calculateTemplate(parsed.values);
    const svg = generateSvg(template);
    const finiteBounds = Number.isFinite(template.width) && Number.isFinite(template.height) && template.width > 0 && template.height > 0;
    const safeSvg = !/<script|foreignObject|\bon\w+=|\bhref=/i.test(svg);
    let geometryConsistent;
    if (template.kind === 'cylinder') {
      geometryConsistent = Math.abs(template.width - parsed.values.top - parsed.values.seam) < 1e-6;
    } else {
      const high = Math.max(parsed.values.top, parsed.values.bottom);
      const low = Math.min(parsed.values.top, parsed.values.bottom);
      geometryConsistent = Math.abs(template.outerRadius * template.angle - high) < 1e-6 && Math.abs(template.innerRadius * template.angle - low) < 1e-6;
    }
    trace.checks.push(
      { name: 'finite_bounds', passed: finiteBounds },
      { name: 'geometry_consistency', passed: geometryConsistent },
      { name: 'safe_svg', passed: safeSvg },
      { name: 'human_review_required', passed: true },
    );
    if (!finiteBounds || !safeSvg || !geometryConsistent) {
      trace.message = 'The calculated output failed a reliability check. Recheck the measurements.';
      return trace;
    }
    trace.status = 'completed';
    trace.result = {
      measurements: parsed.values,
      kind: template.kind,
      cutWidth: rounded(template.width),
      cutHeight: rounded(template.height),
      svgCanvasWidth: rounded(template.width + 2 * (parsed.values.bleed + 0.02)),
      svgCanvasHeight: rounded(template.height + 2 * (parsed.values.bleed + 0.02)),
      reviewRequired: true,
    };
    trace.message = 'Template prepared. Inspect the proposed values, apply them to the form, and review the preview before downloading. Check physical fit with a paper proof.';
  } catch (error) {
    return stop('blocked', 'calculation_range', error.message);
  }
  return trace;
}
