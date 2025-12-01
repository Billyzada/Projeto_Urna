/* script.js — Interface da Urna Eletrônica */

const numeros = document.querySelectorAll('.numero');
const imgCandidato = document.getElementById('imagemCandidato');
const nomeCandidato = document.getElementById('nomeCandidato');
const somConfirma = document.getElementById('somConfirma');

const telaVotacao = document.getElementById('telaVotacao');
const telaFim = document.getElementById('telaFim');
const textoHash = document.getElementById('textoHash');
const textoCripto = document.getElementById('textoCripto');

let votoAtual = '';
let aguardandoVoltar = false;

// 🗳️ Candidatos válidos
const candidatos = {
  '13': { nome: 'Luiz Inácio Lula Molusco Presidente', foto: 'img/candidato13.png' },
  '22': { nome: 'Jair Messias Bolsa de Nabo Presidente', foto: 'img/candidato22.png' }
};

/* Atualiza a interface conforme os números digitados */
function atualizarTela() {
  numeros.forEach((n, i) => {
    n.textContent = votoAtual[i] || '';
  });

  if (candidatos[votoAtual]) {
    imgCandidato.src = candidatos[votoAtual].foto;
    imgCandidato.style.display = 'block';
    nomeCandidato.textContent = candidatos[votoAtual].nome;
  } else if (votoAtual === 'BR') {
    imgCandidato.style.display = 'none';
    nomeCandidato.textContent = 'VOTO EM BRANCO';
  } else if (votoAtual.length === 2 && !candidatos[votoAtual]) {
    imgCandidato.style.display = 'none';
    nomeCandidato.textContent = 'VOTO NULO';
  } else if (votoAtual === '') {
    imgCandidato.style.display = 'none';
    nomeCandidato.textContent = 'Digite seu voto';
  } else {
    imgCandidato.style.display = 'none';
    nomeCandidato.textContent = '';
  }
}

/* Limpa o voto e volta ao estado inicial */
function limparVoto() {
  votoAtual = '';
  numeros.forEach(n => n.textContent = '');
  nomeCandidato.textContent = 'Digite seu voto';
  imgCandidato.style.display = 'none';
}

/* Mostra a tela de confirmação */
function mostrarTelaFim(hash, encrypted) {
  textoHash.textContent = `HASH: ${hash}`;
  textoCripto.textContent = `CRIPTOGRAFADO (base64): ${encrypted}`;
  telaVotacao.style.display = 'none';
  telaFim.style.display = 'flex';
  aguardandoVoltar = true;
}

/* Volta da tela FIM para a votação */
function voltarTelaVotacao() {
  telaFim.style.display = 'none';
  telaVotacao.style.display = 'flex';
  telaVotacao.offsetHeight; // força reflow para evitar bug visual
  limparVoto();
  aguardandoVoltar = false;
}

if (somConfirma) somConfirma.volume = 0.9;

/* Captura o teclado físico */
document.addEventListener('keydown', async (e) => {
  if (aguardandoVoltar) {
    voltarTelaVotacao();
    return;
  }

  // Digitar números
  if (e.key >= '0' && e.key <= '9' && votoAtual.length < 2) {
    votoAtual += e.key;
    atualizarTela();
    return;
  }

  // Corrigir (Backspace)
  if (e.key === 'Backspace') {
    e.preventDefault();
    limparVoto();
    return;
  }

  // Branco (tecla B)
  if (e.key.toLowerCase() === 'b') {
    votoAtual = 'BR';
    atualizarTela();
    return;
  }

  // Confirmar (Enter)
  if (e.key === 'Enter') {
    if (votoAtual === '') {
      alert('Número inválido');
      return;
    }

    let tipoVoto = votoAtual;
    if (!candidatos[votoAtual] && votoAtual !== 'BR') {
      tipoVoto = 'NULO';
    }

    try { somConfirma.play(); } catch (_) {}

    try {
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidato: tipoVoto })
      });

      // ⚠️ Garante que a resposta seja JSON ou exibe erro amigável
      if (!response.ok) throw new Error(`Erro HTTP: ${response.status}`);
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        throw new Error(`Resposta inesperada do servidor: ${text.slice(0, 100)}...`);
      }

      const data = await response.json();
      mostrarTelaFim(data.hash, data.encrypted);
    } catch (err) {
      console.error('❌ Erro ao enviar voto:', err);
      alert('Erro ao enviar voto: ' + err.message);
    }
  }
});

/* Estado inicial ao carregar */
limparVoto();
