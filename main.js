const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const axios = require('axios');
const { retrieveRelevantChunks } = require('./rag/rag');

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js')
    }
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// 🔹 Handler: recebe texto do frontend, aplica RAG, chama LM Studio
ipcMain.handle('analyze-emotion', async (event, userText) => {
  try {
    // 1) Recupera contexto via RAG
    const chunks = retrieveRelevantChunks(userText, 3);
    const contextText = chunks.map(c => `- ${c.text}`).join('\n');

    const prompt = `
Você é um modelo especializado em reconhecimento de emoções em texto.
Analise a mensagem do usuário e responda em JSON com os campos:
- emotion: emoção principal (ex: 'tristeza', 'alegria', 'raiva', 'medo', 'neutro')
- intensity: de 1 a 5
- explanation: explique em português o porquê
- suggestions: sugestões breves de como lidar com essa emoção

Base de conhecimento sobre emoções:
${contextText}

Mensagem do usuário:
"${userText}"
`;

    // 2) Chamada ao LM Studio (ajuste a URL se sua porta for diferente)
    const response = await axios.post(
      'http://localhost:1234/v1/chat/completions',
      {
        model: "omnidimen-4b-emotion", // nome do modelo carregado no LM Studio
        messages: [
          { role: "system", content: "Você é um assistente de análise emocional em português." },
          { role: "user", content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 256
      },
      {
        headers: {
          'Content-Type': 'application/json'
        }
      }
    );

    const content = response.data.choices[0].message.content;

    let parsed;
    try {
      // Tenta extrair JSON da resposta
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        parsed = { raw: content };
      }
    } catch (e) {
      parsed = { raw: content };
    }

    return {
      success: true,
      lmRaw: content,
      result: parsed,
      ragContext: chunks
    };

  } catch (error) {
    console.error('Erro ao chamar LM Studio:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
});
