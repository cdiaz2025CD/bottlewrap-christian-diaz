import { readFile, writeFile } from 'node:fs/promises';
import { runLabelWorkflow } from '../ai-workflow.js';
const root = new URL('../', import.meta.url);
const model = JSON.parse(await readFile(new URL('models/intent-model.json', root)));
const examples = [
  'Create a cylinder template top 8 bottom 8 height 4 seam 0.25 bleed 0.125 inches.',
  'Build a tapered label top 3 bottom 7 height 5 seam 0.5 bleed 0.125 inches.',
  'Create a label top 8 bottom 10 height -1 inches.',
];
const custom = process.argv.slice(2).filter((arg) => arg !== '--save').join(' ');
const inputs = custom ? [custom] : examples;
const runs = inputs.map((input) => ({ input, output: runLabelWorkflow(input, model) }));
console.log(JSON.stringify(runs, null, 2));
if (process.argv.includes('--save')) await writeFile(new URL('evidence/demo-runs.json', root), JSON.stringify(runs, null, 2) + '\n');
