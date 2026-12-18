/**
 * Visualizador Público do Bolão da Mega da Virada (Somente Leitura)
 * Conectado ao mesmo nó do Firebase Realtime Database do site principal.
 */
(() => {
  const DB_NODE = 'bolao_mega_virada/dados_principais';

  const firebaseConfig = {
    apiKey: "AIzaSyB4bwr7n9iKcqGg6DRCPfYiSaokyVc7Cug",
    authDomain: "bolao-mega-virada-e7e51.firebaseapp.com",
    databaseURL: "https://bolao-mega-virada-e7e51-default-rtdb.firebaseio.com",
    projectId: "bolao-mega-virada-e7e51",
    storageBucket: "bolao-mega-virada-e7e51.firebasestorage.app",
    messagingSenderId: "847006863811",
    appId: "1:847006863811:web:e3496b1e4a4bc210786d76"
  };

  let state = {
    config: { nomeBolao: 'Mega da Virada', ano: 2026, valorCota: 0 },
    participantes: [],
    palpites: [],
    sorteioOficial: []
  };

  const pageMeta = {
    'participantes': { title: 'Participantes', sub: 'Lista e status de pagamento em tempo real' },
    'todos-jogos': { title: 'Todos os Jogos', sub: 'Volantes registrados no bolão' },
    'conferencia': { title: 'Conferência Oficial', sub: 'Resultado automático da Mega da Virada' }
  };

  function padDezena(n) {
    return String(n).padStart(2, '0');
  }

  function formatCurrency(val) {
    return Number(val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('T')[0].split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : dateStr;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getNomeParticipante(jogo) {
    if (!jogo.participanteId) return 'Bolão Geral';
    const p = state.participantes.find(item => item.id === jogo.participanteId);
    return p ? p.nome : 'Bolão Geral';
  }

  function atualizarBadge(texto, classe) {
    const badge = document.getElementById('syncStatusBadge');
    if (!badge) return;
    badge.textContent = texto;
    badge.className = `status-badge ${classe}`;
  }

  function renderHeaderSidebar() {
    document.getElementById('sidebarBolaoNome').textContent = state.config.nomeBolao || 'Mega da Virada';
    document.getElementById('sidebarBolaoAno').textContent = `Edição ${state.config.ano || 2026}`;
    document.getElementById('sidebarCotaValor').textContent = formatCurrency(state.config.valorCota);
  }

  function renderParticipantes() {
    const tbody = document.getElementById('tabelaParticipantesBody');
    const busca = (document.getElementById('buscaParticipante').value || '').toLowerCase().trim();
    const filtroStatus = document.getElementById('filtroStatusParticipante').value;

    const filtrados = state.participantes.filter(p => {
      const matchTexto = (p.nome || '').toLowerCase().includes(busca) || (p.telefone || '').toLowerCase().includes(busca);
      const matchStatus = filtroStatus === 'TODOS' || p.status === filtroStatus;
      return matchTexto && matchStatus;
    });

    document.getElementById('contadorParticipantesBadge').textContent = `${state.participantes.length} participante(s)`;

    if (filtrados.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px;">Nenhum participante encontrado.</td></tr>`;
      return;
    }

    tbody.innerHTML = filtrados.map(p => {
      const badgeClass = p.status === 'Pago' ? 'status-pago' : (p.status === 'Parcial' ? 'status-parcial' : 'status-pendente');
      return `
        <tr>
          <td><strong>${escapeHtml(p.nome)}</strong></td>
          <td>${escapeHtml(p.telefone || '-')}</td>
          <td>${p.cotas || 1}</td>
          <td>${formatCurrency(p.valorEsperado)}</td>
          <td><strong>${formatCurrency(p.valorPago)}</strong></td>
          <td>${formatDate(p.dataPagamento)}</td>
          <td><span class="status-badge ${badgeClass}">${escapeHtml(p.status)}</span></td>
        </tr>
      `;
    }).join('');
  }

  function renderTodosJogos() {
    const grid = document.getElementById('gridCardsJogos');
    const busca = (document.getElementById('buscaJogoTexto').value || '').toLowerCase().trim();
    const ordem = document.getElementById('ordenacaoJogos').value;

    let lista = state.palpites.map(j => ({
      ...j,
      participanteNome: getNomeParticipante(j)
    }));

    if (busca) {
      lista = lista.filter(j => {
        const matchNum = String(j.numeroJogo).includes(busca) || `#${padDezena(j.numeroJogo)}`.includes(busca);
        const matchDezena = (j.dezenas || []).some(d => padDezena(d).includes(busca) || String(d) === busca);
        const matchNome = j.participanteNome.toLowerCase().includes(busca);
        return matchNum || matchDezena || matchNome;
      });
    }

    lista.sort((a, b) => ordem === 'numero_desc' ? b.numeroJogo - a.numeroJogo : a.numeroJogo - b.numeroJogo);

    document.getElementById('contadorJogosBadge').textContent = `${lista.length} jogo(s) exibido(s) de ${state.palpites.length}`;

    if (lista.length === 0) {
      grid.innerHTML = `<div class="text-muted" style="grid-column:1/-1;text-align:center;padding:30px;">Nenhum jogo encontrado.</div>`;
      return;
    }

    grid.innerHTML = lista.map(j => `
      <article class="game-card">
        <div class="game-card-header">
          <span class="game-number">JOGO #${padDezena(j.numeroJogo)}</span>
          <span class="text-muted">${formatDate(j.dataCadastro)}</span>
        </div>
        <div class="game-participant">${escapeHtml(j.participanteNome)}</div>
        <div class="game-balls">
          ${(j.dezenas || []).map(d => `<span class="ball">${padDezena(d)}</span>`).join('')}
        </div>
      </article>
    `).join('');
  }

  function renderConferencia() {
    const tbody = document.getElementById('tabelaConferenciaBody');
    const aviso = document.getElementById('avisoSemSorteio');
    const filtro = document.getElementById('filtroConferenciaCategoria').value;
    const sorteadas = state.sorteioOficial || [];

    if (sorteadas.length !== 6) {
      aviso.classList.remove('hidden');
      tbody.innerHTML = `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px;">Aguardando divulgação do resultado oficial.</td></tr>`;
      return;
    }

    aviso.classList.add('hidden');

    let resultados = state.palpites.map(jogo => {
      const dezenas = jogo.dezenas || [];
      const correspondentes = dezenas.filter(d => sorteadas.includes(d));
      const acertos = correspondentes.length;
      let categoria = 'NÃO PREMIADO';
      if (acertos === 6) categoria = 'SENA';
      else if (acertos === 5) categoria = 'QUINA';
      else if (acertos === 4) categoria = 'QUADRA';

      return {
        ...jogo,
        participanteNome: getNomeParticipante(jogo),
        sorteadas,
        correspondentes,
        acertos,
        categoria
      };
    }).sort((a, b) => b.acertos - a.acertos || a.numeroJogo - b.numeroJogo);

    resultados = resultados.filter(r => {
      if (filtro === 'TODOS') return true;
      if (filtro === 'PREMIADOS') return r.acertos >= 4;
      return r.categoria === filtro;
    });

    if (resultados.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="text-muted" style="text-align:center;padding:24px;">Nenhum jogo encontrado para este filtro.</td></tr>`;
      return;
    }

    tbody.innerHTML = resultados.map(r => {
      const rowClass = r.categoria === 'SENA' ? 'row-sena' : (r.categoria === 'QUINA' ? 'row-quina' : (r.categoria === 'QUADRA' ? 'row-quadra' : ''));
      const badgeClass = r.acertos >= 4 ? 'status-pago' : 'status-pendente';

      return `
        <tr class="${rowClass}">
          <td><strong>#${padDezena(r.numeroJogo)}</strong></td>
          <td><strong>${escapeHtml(r.participanteNome)}</strong></td>
          <td>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              ${(r.dezenas || []).map(d => {
                const acertou = r.correspondentes.includes(d);
                return `<span class="ball ball-sm ${acertou ? 'matched' : 'ball-muted'}">${padDezena(d)}</span>`;
              }).join('')}
            </div>
          </td>
          <td>${r.sorteadas.map(padDezena).join(' - ')}</td>
          <td><strong>${r.correspondentes.length > 0 ? r.correspondentes.map(padDezena).join(', ') : '-'}</strong></td>
          <td><strong>${r.acertos}</strong></td>
          <td><span class="status-badge ${badgeClass}">${r.categoria}</span></td>
        </tr>
      `;
    }).join('');
  }

  function refreshAll() {
    renderHeaderSidebar();
    renderParticipantes();
    renderTodosJogos();
    renderConferencia();
  }

  function navigateTo(pageKey) {
    document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));

    document.getElementById(`page-${pageKey}`)?.classList.add('active');
    document.querySelector(`.nav-item[data-page="${pageKey}"]`)?.classList.add('active');

    if (pageMeta[pageKey]) {
      document.getElementById('pageTitle').textContent = pageMeta[pageKey].title;
      document.getElementById('pageSubtitle').textContent = pageMeta[pageKey].sub;
    }

    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  }

  function initFirebaseReadOnly() {
    if (typeof firebase === 'undefined') {
      atualizarBadge('⚠️ Erro ao carregar SDK Firebase', 'status-pendente');
      return;
    }

    if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
    const db = firebase.database();

    db.ref('.info/connected').on('value', (snap) => {
      if (snap.val() === true) {
        atualizarBadge('🟢 Ao Vivo', 'status-pago');
      } else {
        atualizarBadge('🔴 Offline', 'status-pendente');
      }
    });

    db.ref(DB_NODE).on('value', (snapshot) => {
      const data = snapshot.val();
      if (!data) return;
      state = {
        config: { nomeBolao: 'Mega da Virada', ano: 2026, valorCota: 0, ...(data.config || {}) },
        participantes: Array.isArray(data.participantes) ? data.participantes : Object.values(data.participantes || {}),
        palpites: Array.isArray(data.palpites) ? data.palpites : Object.values(data.palpites || {}),
        sorteioOficial: Array.isArray(data.sorteioOficial) ? data.sorteioOficial : Object.values(data.sorteioOficial || {})
      };
      refreshAll();
    });
  }

  function init() {
    document.querySelectorAll('.nav-item, .mobile-menu-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.body.classList.remove('mobile-menu-open');
      navigateTo(btn.dataset.page);
    });
  });

  document.getElementById('mobileBackBtn')?.addEventListener('click', () => {
    document.body.classList.add('mobile-menu-open');
    document.getElementById('pageTitle').textContent = state.config.nomeBolao || 'Mega da Virada';
    document.getElementById('pageSubtitle').textContent = 'Toque em uma opção abaixo para consultar';
  });

  if (window.innerWidth <= 768) {
    document.body.classList.add('mobile-menu-open');
    document.getElementById('pageTitle').textContent = state.config.nomeBolao || 'Mega da Virada';
    document.getElementById('pageSubtitle').textContent = 'Toque em uma opção abaixo para consultar';
  }

    document.getElementById('openSidebarBtn')?.addEventListener('click', () => {
      document.getElementById('sidebar').classList.add('open');
      document.getElementById('sidebarOverlay').classList.add('open');
    });
    const closeMobile = () => {
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarOverlay').classList.remove('open');
    };
    document.getElementById('closeSidebarBtn')?.addEventListener('click', closeMobile);
    document.getElementById('sidebarOverlay')?.addEventListener('click', closeMobile);

    document.getElementById('buscaParticipante').addEventListener('input', renderParticipantes);
    document.getElementById('filtroStatusParticipante').addEventListener('change', renderParticipantes);
    document.getElementById('buscaJogoTexto').addEventListener('input', renderTodosJogos);
    document.getElementById('ordenacaoJogos').addEventListener('change', renderTodosJogos);
    document.getElementById('filtroConferenciaCategoria').addEventListener('change', renderConferencia);

    refreshAll();
    initFirebaseReadOnly();
  }

  document.addEventListener('DOMContentLoaded', init);
})();