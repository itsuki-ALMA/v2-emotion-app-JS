const userTextEl = document.getElementById('userText');
const analyzeBtn = document.getElementById('analyzeBtn');

const emotionValueEl = document.getElementById('emotionValue');
const intensityValueEl = document.getElementById('intensityValue');
const explanationValueEl = document.getElementById('explanationValue');
const suggestionsValueEl = document.getElementById('suggestionsValue');
const ragListEl = document.getElementById('ragList');
const rawOutputEl = document.getElementById('rawOutput');

analyzeBtn.addEventListener('click', async () => {
  const text = userTextEl.value.trim();
  if (!text) {
    alert('Digite um texto para analisar.');
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analisando...';

  try {
    const response = await window.emotionAPI.analyze(text);

    if (!response.success) {
      alert('Erro ao analisar emoção: ' + response.error);
      return;
    }

    // Atualiza resultado estruturado
    const result = response.result || {};

    emotionValueEl.textContent = result.emotion || '-';
    intensityValueEl.textContent = result.intensity || '-';
    explanationValueEl.textContent = result.explanation || result.raw || '-';
    suggestionsValueEl.textContent = result.suggestions || '-';

    // Atualiza contexto RAG
    ragListEl.innerHTML = '';
    (response.ragContext || []).forEach(item => {
      const li = document.createElement('li');
      li.textContent = `${item.emotion.toUpperCase()}: ${item.text}`;
      ragListEl.appendChild(li);
    });

    // Resposta bruta do modelo
    rawOutputEl.textContent = response.lmRaw || '';

  } catch (err) {
    console.error(err);
    alert('Erro inesperado ao analisar emoção.');
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Analisar Emoção';
  }
});
