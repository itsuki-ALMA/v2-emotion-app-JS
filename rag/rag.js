const fs = require('fs');
const path = require('path');
const cosineSimilarity = require('cosine-similarity');

const dataPath = path.join(__dirname, 'data', 'emotions_knowledge.json');

let knowledgeBase = [];

// Carrega base de conhecimento
function loadKnowledgeBase() {
  if (knowledgeBase.length === 0) {
    const raw = fs.readFileSync(dataPath, 'utf-8');
    knowledgeBase = JSON.parse(raw);
  }
  return knowledgeBase;
}

// Tokenização simples (pode ser melhorada)
function tokenize(text) {
  return text
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[^a-zA-Zà-úÀ-Ú0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

// Cria um vetor bag-of-words simples
function textToVector(text, vocabulary) {
  const tokens = tokenize(text);
  const vector = new Array(vocabulary.length).fill(0);
  tokens.forEach(token => {
    const index = vocabulary.indexOf(token);
    if (index !== -1) {
      vector[index] += 1;
    }
  });
  return vector;
}

// RAG: retornar top k trechos relevantes para o texto do usuário
function retrieveRelevantChunks(userText, k = 2) {
  const kb = loadKnowledgeBase();
  const corpusTexts = kb.map(item => item.text);

  // Vocabulário
  const vocabulary = Array.from(new Set(
    corpusTexts
      .concat(userText)
      .flatMap(t => tokenize(t))
  ));

  const userVector = textToVector(userText, vocabulary);

  const scored = kb.map(item => {
    const itemVector = textToVector(item.text, vocabulary);
    const score = cosineSimilarity(userVector, itemVector);
    return { ...item, score };
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, k);
}

module.exports = {
  retrieveRelevantChunks
};
