import test from "node:test";
import assert from "node:assert/strict";

import {
  validateMeasurements,
  calculateTemplate,
  generateSvg,
  createSummary,
} from "./geometry.js";

test("invalid measurements produce field errors", () => {
  for (const height of ["", "0", "-2", "abc"]) {
    const result = validateMeasurements({
      top: "8",
      bottom: "10",
      height,
    });

    assert.ok(result.errors.height);
  }
});

test("equal circumferences produce an 8 by 4 rectangle", () => {
  const result = calculateTemplate({
    top: 8,
    bottom: 8,
    height: 4,
  });

  assert.equal(result.kind, "cylinder");
  assert.equal(result.width, 8);
  assert.equal(result.height, 4);
});

test("taper calculations match an independent 3-4-5 triangle", () => {
  // Container radii are 2 and 5 inches.
  // Their difference is 3. Vertical height is 4.
  // The shoulder's slant height should therefore be 5.
  const result = calculateTemplate({
    top: 4 * Math.PI,
    bottom: 10 * Math.PI,
    height: 4,
  });

  const tolerance = 0.000001;

  assert.equal(result.kind, "taper");
  assert.ok(Math.abs(result.slant - 5) < tolerance);

  const outerArcLength = result.outerRadius * result.angle;
  const innerArcLength = result.innerRadius * result.angle;

  assert.ok(
    Math.abs(outerArcLength - 10 * Math.PI) < tolerance
  );

  assert.ok(
    Math.abs(innerArcLength - 4 * Math.PI) < tolerance
  );
});

test("SVG export includes physical dimensions in inches", () => {
  const template = calculateTemplate({
    top: 8,
    bottom: 8,
    height: 4,
  });

  const svg = generateSvg(template);

  // The canvas includes a 0.02-inch margin on each side.
  assert.ok(svg.includes('width="8.04in"'));
  assert.ok(svg.includes('height="4.04in"'));
});

test("seam overlap extends a cylinder's width", () => {
  const result = calculateTemplate({
    top: 8,
    bottom: 8,
    height: 4,
    seam: 0.25,
  });

  assert.equal(result.width, 8.25);
  assert.equal(result.height, 4);
  assert.equal(result.measurements.seam, 0.25);
});

test("negative seam overlap produces a field error", () => {
  const result = validateMeasurements({
    top: "8",
    bottom: "10",
    height: "4",
    seam: "-1",
  });

  assert.ok(result.errors.seam);
});

test("tapered seam tab expands the template bounds correctly", () => {
  // These measurements create a 90-degree sector.
  // Its right joining edge is at 45 degrees.
  const measurements = {
    top: 2 * Math.PI,
    bottom: 4 * Math.PI,
    height: Math.sqrt(15),
  };

  const original = calculateTemplate({
    ...measurements,
    seam: 0,
  });

  const extended = calculateTemplate({
    ...measurements,
    seam: 0.5,
  });

  const expectedIncrease = 0.5 / Math.sqrt(2);
  const tolerance = 0.000001;

  assert.ok(
    Math.abs(
      extended.width - original.width - expectedIncrease
    ) < tolerance
  );

  assert.ok(
    Math.abs(
      extended.height - original.height - expectedIncrease
    ) < tolerance
  );
});

test("bleed defaults to zero for earlier callers", () => {
  const template = calculateTemplate({ top: 8, bottom: 8, height: 4 });
  assert.equal(template.measurements.bleed, 0);
  assert.doesNotMatch(generateSvg(template), /id="bleed"/);
});

test("invalid bleed values produce field errors", () => {
  for (const bleed of ["", "-0.1", "abc", "Infinity"]) {
    const result = validateMeasurements({ top: 8, bottom: 10, height: 4, bleed });
    assert.ok(result.errors.bleed);
  }
});

test("bleed expands the SVG canvas without enlarging the cylinder cut", () => {
  const template = calculateTemplate({ top: 8, bottom: 8, height: 4, seam: 0.25, bleed: 0.125 });
  assert.equal(template.width, 8.25);
  assert.equal(template.height, 4);
  const svg = generateSvg(template);
  assert.match(svg, /width="8.54in"/);
  assert.match(svg, /height="4.29in"/);
  assert.match(svg, /id="bleed"/);
  assert.match(svg, /id="cut"/);
  assert.match(svg, /stroke-width="0.25"/);
  assert.match(svg, /stroke-linejoin="round"/);
  assert.ok(svg.indexOf('id="bleed"') < svg.indexOf('id="cut"'));
});

test("taper bleed follows the seam-inclusive path", () => {
  const template = calculateTemplate({ top: 8, bottom: 10, height: 4, seam: 0.5, bleed: 0.125 });
  const svg = generateSvg(template);
  const pathMatches = [...svg.matchAll(/<path d="([^"]+)"/g)];
  assert.equal(pathMatches.length, 2);
  assert.equal(pathMatches[0][1], template.path);
  assert.equal(pathMatches[1][1], template.path);
  assert.match(svg, /fill="white"/);
});

test("the measurement record retains both allowances", () => {
  const template = calculateTemplate({ top: 8, bottom: 10, height: 4, seam: 0.5, bleed: 0.125 });
  const summary = createSummary(template, { version: 2, reviewedAt: "2026-12-03T17:00:00Z" });
  assert.equal(summary.measurements.bleed, 0.125);
  assert.equal(summary.allowances.bleed, 0.125);
  assert.equal(summary.allowances.seam, 0.5);
  assert.equal(summary.modelVersion, "single-section-2");
});
