import express from 'express';
import bodyParser from 'body-parser';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Caminho para a pasta frontend
const frontendPath = path.join(__dirname, '..', 'frontend');

// 📁 Caminho das chaves
const publicKey = fs.readFileSync(path.join(__dirname, '..', 'keys', 'public.pem'), 'utf8');
const privateKey = fs.readFileSync(path.join(__dirname, '..', 'keys', 'private.pem'), 'utf8');

const app = express();
app.use(bodyParser.json());

const votos = [];

// ✅ POST / — recebe votos e faz hash + criptografia RSA
app.post('/', (req, res) => {
  try {
    const { candidato } = req.body;
    if (!candidato || typeof candidato !== 'string') {
      return res.status(400).json({ error: 'Candidato inválido' });
    }

    // Gera hash único
    const timestamp = Date.now();
    const salt = crypto.randomUUID();
    const hash = crypto.createHash('sha256')
      .update(`${candidato}-${timestamp}-${salt}`)
      .digest('hex');

    // 🔐 Criptografa o voto com a chave pública
    const encrypted = crypto.publicEncrypt(
      {
        key: publicKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: 'sha256'
      },
      Buffer.from(candidato)
    ).toString('base64');

    votos.push({ candidato: encrypted, hash, timestamp });

    res.json({ hash, encrypted });
  } catch (err) {
    console.error('❌ Erro ao processar voto:', err);
    res.status(500).json({ error: 'Erro interno no servidor' });
  }
});

// ✅ GET /contagens — descriptografa e conta os votos
app.get('/contagens', (req, res) => {
  const contagem = {};

  for (const voto of votos) {
    try {
      const decrypted = crypto.privateDecrypt(
        {
          key: privateKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: 'sha256'
        },
        Buffer.from(voto.candidato, 'base64')
      ).toString();

      contagem[decrypted] = (contagem[decrypted] || 0) + 1;
    } catch (e) {
      console.error('Erro ao descriptografar voto:', e);
    }
  }

  res.json({ total: votos.length, contagem });
});

// 🌐 Servir a interface da urna
app.use(express.static(frontendPath));
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

const PORT = 3000;
app.listen(PORT, () => console.log(`🗳️ Servidor no ar em: http://localhost:${PORT}`));
