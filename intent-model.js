// Multinomial naive Bayes with Laplace smoothing. Parameters are fitted
// from labeled examples by scripts/train-model.mjs, never by the UI.
export function tokenize(text) {
  return String(text).toLowerCase().match(/[a-z]+/g) ?? [];
}

export function trainIntentModel(examples) {
  const labels = [...new Set(examples.map((example) => example.intent))].sort();
  const vocabulary = [...new Set(examples.flatMap((example) => tokenize(example.text)))].sort();
  const classes = {};
  for (const label of labels) {
    const rows = examples.filter((example) => example.intent === label);
    const counts = Object.fromEntries(vocabulary.map((token) => [token, 0]));
    let total = 0;
    for (const row of rows) {
      for (const token of tokenize(row.text)) {
        counts[token] += 1;
        total += 1;
      }
    }
    classes[label] = {
      logPrior: Math.log(rows.length / examples.length),
      logLikelihoods: Object.fromEntries(vocabulary.map((token) => [
        token, Math.log((counts[token] + 1) / (total + vocabulary.length)),
      ])),
      examples: rows.length,
    };
  }
  return { version: 'intent-nb-1', algorithm: 'multinomial-naive-bayes', alpha: 1, trainingExamples: examples.length, labels, vocabulary, classes };
}

export function predictIntent(text, model) {
  const tokens = tokenize(text);
  const known = tokens.filter((token) => Object.hasOwn(model.classes[model.labels[0]].logLikelihoods, token));
  const scores = model.labels.map((intent) => {
    const parameters = model.classes[intent];
    const score = known.reduce((sum, token) => sum + parameters.logLikelihoods[token], parameters.logPrior);
    return { intent, score };
  });
  const maximum = Math.max(...scores.map((item) => item.score));
  const denominator = scores.reduce((sum, item) => sum + Math.exp(item.score - maximum), 0);
  const ranked = scores.map((item) => ({
    intent: item.intent,
    confidence: Math.exp(item.score - maximum) / denominator,
  })).sort((left, right) => right.confidence - left.confidence);
  return {
    intent: ranked[0].intent,
    confidence: ranked[0].confidence,
    margin: ranked[0].confidence - ranked[1].confidence,
    vocabularyCoverage: tokens.length ? known.length / tokens.length : 0,
    scores: ranked,
  };
}
