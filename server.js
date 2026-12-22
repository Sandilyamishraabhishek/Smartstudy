const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 2 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch (e) {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function httpsPostJson(urlString, headers, payload) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(urlString);
    const body = JSON.stringify(payload);
    const req = https.request(
      {
        hostname: parsed.hostname,
        port: parsed.port || 443,
        path: parsed.pathname + parsed.search,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
          ...headers
        }
      },
      (apiRes) => {
        let raw = '';
        apiRes.on('data', (chunk) => { raw += chunk; });
        apiRes.on('end', () => {
          try {
            const json = JSON.parse(raw || '{}');
            resolve({ status: apiRes.statusCode, data: json });
          } catch (e) {
            resolve({ status: apiRes.statusCode, data: { raw } });
          }
        });
      }
    );
    req.setTimeout(25000, () => {
      req.destroy(new Error('AI API request timed out'));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function handleAiRequest(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
  } catch (e) {
    return sendJson(res, 400, { ok: false, error: e.message });
  }

  const provider = (body.provider || 'gemini').toLowerCase();
  const model = body.model || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');
  const prompt = String(body.prompt || '').trim();
  const systemInstruction = String(body.system || 'You are Ollie, a warm, encouraging AI tutor for children in Classes 6 to 12.').trim();
  const apiKey = String(body.apiKey || '').trim() || (provider === 'openai' ? process.env.OPENAI_API_KEY : process.env.GEMINI_API_KEY) || '';

  if (!prompt) {
    return sendJson(res, 400, { ok: false, error: 'Prompt is required.' });
  }

  if (!apiKey) {
    return sendJson(res, 200, {
      ok: false,
      fallback: true,
      error: 'No API key configured. Using SmartStudy built-in AI tutor.'
    });
  }

  try {
    if (provider === 'openai') {
      const endpoint = (body.baseUrl || 'https://api.openai.com/v1/chat/completions').trim();
      const result = await httpsPostJson(
        endpoint,
        { Authorization: `Bearer ${apiKey}` },
        {
          model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt }
          ],
          temperature: 0.6
        }
      );
      if (result.status >= 400) {
        return sendJson(res, 200, {
          ok: false,
          fallback: true,
          error: (result.data && result.data.error && result.data.error.message) || `OpenAI API error (${result.status})`
        });
      }
      const text = result.data?.choices?.[0]?.message?.content || '';
      return sendJson(res, 200, { ok: true, provider: 'openai', model, text });
    }

    // Default: Google Gemini API
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const result = await httpsPostJson(endpoint, {}, {
      system_instruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
        responseMimeType: body.expectJson ? 'application/json' : 'text/plain'
      }
    });

    if (result.status >= 400) {
      return sendJson(res, 200, {
        ok: false,
        fallback: true,
        error: (result.data && result.data.error && result.data.error.message) || `Gemini API error (${result.status})`
      });
    }
    const text = result.data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return sendJson(res, 200, { ok: true, provider: 'gemini', model, text });
  } catch (err) {
    return sendJson(res, 200, {
      ok: false,
      fallback: true,
      error: err.message || 'Failed to reach AI API.'
    });
  }
}

http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];

  if (req.method === 'POST' && cleanUrl === '/api/ai') {
    handleAiRequest(req, res);
    return;
  }

  if (req.method === 'GET' && cleanUrl === '/api/ai/status') {
    return sendJson(res, 200, {
      ok: true,
      serverHasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
      serverHasOpenAIKey: Boolean(process.env.OPENAI_API_KEY)
    });
  }

  let filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  fs.readFile(filePath, (err, content) => {
    if (err) {
      fs.readFile(path.join(ROOT, 'index.html'), (err2, fallback) => {
        if (err2) {
          res.writeHead(404);
          return res.end('Not found');
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(fallback);
      });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  });
}).listen(PORT, () => {
  console.log(`SmartStudy is live at http://localhost:${PORT}`);
});
