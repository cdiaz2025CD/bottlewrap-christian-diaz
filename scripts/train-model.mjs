import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { trainIntentModel } from '../intent-model.js';
const examples = JSON.parse(await readFile(new URL('../data/intent-training.json', import.meta.url)));
const model = trainIntentModel(examples);
await mkdir(new URL('../models/', import.meta.url), { recursive: true });
await writeFile(new URL('../models/intent-model.json', import.meta.url), JSON.stringify(model, null, 2) + '\n');
console.log(`Trained ${model.algorithm}: ${examples.length} labeled examples, ${model.labels.length} intents, ${model.vocabulary.length} tokens.`);
