import { readFile, writeFile } from 'node:fs/promises';
import { predictIntent } from '../intent-model.js';
const root = new URL('../', import.meta.url);
const model = JSON.parse(await readFile(new URL('models/intent-model.json', root)));
const heldout = JSON.parse(await readFile(new URL('data/intent-heldout.json', root)));
const rows = heldout.map((example) => {
  const prediction = predictIntent(example.text, model);
  return {
    input: example.text,
    expected: example.intent,
    predicted: prediction.intent,
    confidence: Number(prediction.confidence.toFixed(6)),
    correct: prediction.intent === example.intent,
  };
});
const correct = rows.filter((row) => row.correct).length;
const result = { modelVersion: model.version, trainingExamples: model.trainingExamples, heldoutExamples: rows.length, correct, accuracy: correct / rows.length, note: 'Small synthetic English fixture set. Confidence is not calibrated. These results do not establish real-world accuracy.', rows };
console.log(JSON.stringify(result, null, 2));
if (process.argv.includes('--save')) await writeFile(new URL('evidence/intent-evaluation.json', root), JSON.stringify(result, null, 2) + '\n');
