import { runLabelWorkflow } from './ai-workflow.js';

export function initializeAssistant(form, applyMeasurements) {
  const requestInput = document.querySelector('#ai-request');
  const prepareButton = document.querySelector('#ai-prepare');
  const applyButton = document.querySelector('#ai-apply');
  const message = document.querySelector('#ai-message');
  const traceOutput = document.querySelector('#ai-trace');
  let model = null;
  let proposal = null;
  let revision = 0;

  function invalidateProposal() {
    revision += 1;
    proposal = null;
    applyButton.disabled = true;
    message.textContent = '';
    traceOutput.textContent = '';
  }
  requestInput.addEventListener('input', invalidateProposal);
  form.addEventListener('input', invalidateProposal);

  prepareButton.addEventListener('click', async () => {
    invalidateProposal();
    const request = requestInput.value;
    const requestRevision = revision;
    prepareButton.disabled = true;
    message.textContent = 'Checking the request…';
    try {
      if (model === null) {
        const response = await fetch('./models/intent-model.json');
        if (!response.ok) throw new Error('Model could not be loaded.');
        model = await response.json();
      }
      if (requestRevision !== revision) return;
      const trace = runLabelWorkflow(request, model);
      message.textContent = trace.message;
      traceOutput.textContent = JSON.stringify(trace, null, 2);
      if (trace.status === 'completed' && trace.result) {
        proposal = trace;
        applyButton.disabled = false;
      }
    } catch {
      if (requestRevision === revision) {
        message.textContent = 'The AI assistant is unavailable. You can still enter measurements and use the calculator.';
      }
    } finally {
      prepareButton.disabled = false;
    }
  });

  applyButton.addEventListener('click', () => {
    if (proposal === null) return;
    applyMeasurements(proposal.result.measurements, proposal);
    proposal = null;
    applyButton.disabled = true;
    message.textContent = 'Values applied as a new draft. Check the preview and confirm its review before downloading.';
  });
}
