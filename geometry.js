export const MODEL_VERSION = "single-section-2";

export function validateMeasurements(raw) {
  const values = {};
  const errors = {};

  const labels = {
    top: "Top circumference",
    bottom: "Bottom circumference",
    height: "Section height",
  };

  for (const [name, label] of Object.entries(labels)) {
    const text = String(raw[name] ?? "").trim();
    const value = Number(text);

    if (text === "" || !Number.isFinite(value) || value <= 0) {
      errors[name] = `${label} must be a number greater than zero.`;
    } else {
      values[name] = value;
    }
  }

  // Older callers that omit seam overlap use zero.
  const seamText = String(raw.seam ?? "0").trim();
  const seam = Number(seamText);

  if (seamText === "" || !Number.isFinite(seam) || seam < 0) {
    errors.seam = "Seam overlap must be zero or greater.";
  } else {
    values.seam = seam;
  }

  const bleedText = String(raw.bleed ?? "0").trim();
  const bleed = Number(bleedText);

  if (bleedText === "" || !Number.isFinite(bleed) || bleed < 0) {
    errors.bleed = "Bleed must be zero or greater.";
  } else {
    values.bleed = bleed;
  }

  return { values, errors };
}

export function calculateTemplate(measurements) {
  const { values, errors } = validateMeasurements(measurements);

  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors).join(" "));
  }

  const { top, bottom, height, seam } = values;

 // A straight section unfolds into a rectangle.
// Seam overlap extends its right joining edge.
if (top === bottom) {
  const width = top + seam;

  if (!Number.isFinite(width)) {
    throw new Error("The template width exceeds the supported range.");
  }

  return {
    kind: "cylinder",
    width,
    height,
    path: `M 0 0 H ${width} V ${height} H 0 Z`,
    measurements: values,
  };
}

  // A tapered section unfolds into a curved band.
  const difference = Math.abs(top - bottom);
  const radiusDifference = difference / (2 * Math.PI);
  const slant = Math.hypot(height, radiusDifference);

  const outerRadius = slant * (Math.max(top, bottom) / difference);
  const innerRadius = slant * (Math.min(top, bottom) / difference);
  const angle = difference / slant;

  if (angle < 1e-9) {
    throw new Error(
      "These circumferences are too close for a reliable tapered export. " +
      "Use equal values for a straight section or recheck your measurements."
    );
  }

  const halfAngle = angle / 2;

  const outerX = outerRadius * Math.sin(halfAngle);
  const innerX = innerRadius * Math.sin(halfAngle);

  // This form avoids subtracting two nearly equal numbers.
  const outerY =
    2 * outerRadius * Math.sin(halfAngle / 2) ** 2;

  const innerY =
    slant + 2 * innerRadius * Math.sin(halfAngle / 2) ** 2;

  const horizontalExtent =
    halfAngle >= Math.PI / 2 ? outerRadius : outerX;

   // Extend the right joining edge perpendicular to that edge.
  const seamOffsetX = seam * Math.cos(halfAngle);
  const seamOffsetY = seam * Math.sin(halfAngle);

  const outerTabX =
    horizontalExtent + outerX + seamOffsetX;

  const outerTabY = outerY + seamOffsetY;

  const innerTabX =
    horizontalExtent + innerX + seamOffsetX;

  const innerTabY = innerY + seamOffsetY;

  // Include the tab when calculating the preview and export bounds.
  const minX = Math.min(0, outerTabX, innerTabX);

  const maxX = Math.max(
    2 * horizontalExtent,
    outerTabX,
    innerTabX
  );

  const width = maxX - minX;

  const templateHeight = Math.max(
    outerY,
    innerY,
    outerTabY,
    innerTabY
  );

  const calculatedValues = [
    slant,
    outerRadius,
    innerRadius,
    angle,
    width,
    templateHeight,
  ];

  const geometryIsValid = calculatedValues.every(
    (value) => Number.isFinite(value) && value > 0
  );

  if (!geometryIsValid) {
    throw new Error(
      "These measurements exceed the supported calculation range."
    );
  }

  // Move the complete shape into positive horizontal coordinates.
  const centerX = horizontalExtent - minX;
  const largeArc = angle > Math.PI ? 1 : 0;

  const path = [
    `M ${centerX - outerX} ${outerY}`,

    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${
      centerX + outerX
    } ${outerY}`,

    `L ${outerTabX - minX} ${outerTabY}`,

    `L ${innerTabX - minX} ${innerTabY}`,

    `L ${centerX + innerX} ${innerY}`,

    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${
      centerX - innerX
    } ${innerY}`,

    "Z",
  ].join(" ");

  return {
    kind: "taper",
    width,
    height: templateHeight,
    path,
    slant,
    outerRadius,
    innerRadius,
    angle,
    measurements: values,
  };
}

export function generateSvg(template) {
  const { width, height, path } = template;
  const bleed = template.measurements.bleed;

  // A round stroke has radius bleed around the complete cut boundary.
  // The white cut fill covers the inward half, leaving the outside guide.
  // A separate canvas margin prevents either guide from being clipped.
  const margin = bleed + 0.02;
  const canvasWidth = width + 2 * margin;
  const canvasHeight = height + 2 * margin;

  if (![canvasWidth, canvasHeight, 2 * bleed].every(Number.isFinite)) {
    throw new Error("The bleed exceeds the supported export range.");
  }

  const bleedGuide = bleed > 0
    ? `<g id="bleed" aria-label="Outside bleed guide">
        <path d="${path}" fill="none" stroke="#c33131"
          stroke-width="${2 * bleed}" stroke-linejoin="round"
          stroke-linecap="round"/>
      </g>`
    : "";

  return `<svg
    xmlns="http://www.w3.org/2000/svg"
    width="${canvasWidth}in"
    height="${canvasHeight}in"
    viewBox="0 0 ${canvasWidth} ${canvasHeight}"
  >
    <title>BottleWrap label template</title>
    <desc>
      Print at 100 percent scale and check physical fit with a paper proof.
    </desc>
    <g transform="translate(${margin} ${margin})">
      ${bleedGuide}
      <g id="cut" aria-label="Cut boundary">
        <path d="${path}" fill="white" stroke="black"
          stroke-width="0.01" stroke-linejoin="round"/>
      </g>
    </g>
  </svg>`;
}

export function createSummary(template, review, aiEvidence = null) {
  return {
    project: "BottleWrap Label Planning Assistant",
    modelVersion: MODEL_VERSION,
    units: "in",
    measurements: template.measurements,
    candidateVersion: review.version,
    reviewedAt: review.reviewedAt,
    templateSize: {
      width: template.width,
      height: template.height,
    },
    aiUsed: aiEvidence !== null,
    aiAssistance: aiEvidence === null ? null : {
      workflowVersion: aiEvidence.workflowVersion,
      classification: aiEvidence.classification,
      checks: aiEvidence.checks,
    },
    allowances: {
      seam: template.measurements.seam,
      bleed: template.measurements.bleed,
      bleedGuide: "Red outside band with round joins around the full cut shape, including the seam tab.",
      canvasMargin: 0.02,
    },
    notice: "Print at 100 percent scale and check fit with a paper proof.",
  };
}
