document.addEventListener('DOMContentLoaded', () => {
    const btnHamburguer = document.getElementById('btn-hamburguer');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    function toggleMenu() {
        if (!sidebar || !overlay) return;
        sidebar.classList.toggle('-translate-x-full');
        overlay.classList.toggle('hidden');
    }

    btnHamburguer?.addEventListener('click', toggleMenu);
    overlay?.addEventListener('click', toggleMenu);
});

const CHAVE_PERFIL = 'argos-gerente-perfil';
const CHAVE_NOTIFICACOES = 'argos-gerente-notificacoes';
const TAMANHO_MAXIMO_FOTO = 5 * 1024 * 1024;

let perfil = { nome: '', email: '', foto: '' };
let notificacoes = { alertasCriticos: true, violacoesSla: true, resumoDiario: false };

function porId(id) { return document.getElementById(id); }

function ler(chave, padrao) {
    try { return { ...padrao, ...JSON.parse(localStorage.getItem(chave)) }; }
    catch (erro) { return { ...padrao }; }
}

function salvar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); }
    catch (erro) { console.warn('Não foi possível salvar no navegador:', erro); }
}

function mostrarMensagem(id, texto) {
    const elemento = porId(id);
    if (!elemento) return;
    elemento.textContent = texto || '';
    elemento.classList.toggle('hidden', !texto);
}

function mensagemDaResposta(resposta, padrao) {
    const dados = resposta?.dados;
    if (typeof dados === 'string') return dados;
    if (dados?.res) return dados.res;
    if (dados?.erro?.sqlMessage) return dados.erro.sqlMessage;
    return padrao;
}

function renderizarPerfil() {
    const inicial = (perfil.nome || '').trim().charAt(0).toUpperCase();
    if (porId('nome-card')) porId('nome-card').textContent = perfil.nome || '';
    if (porId('email-card')) porId('email-card').textContent = perfil.email || '';
    if (porId('input-nome')) porId('input-nome').value = perfil.nome || '';
    if (porId('input-email')) porId('input-email').value = perfil.email || '';
    if (porId('nome_title')) porId('nome_title').textContent = perfil.nome || '';

    document.querySelectorAll('[data-avatar-foto]').forEach(imagem => {
        if (perfil.foto) imagem.src = perfil.foto;
        imagem.classList.toggle('hidden', !perfil.foto);
    });
    document.querySelectorAll('[data-avatar-letra]').forEach(letra => {
        letra.textContent = inicial;
        letra.classList.toggle('hidden', Boolean(perfil.foto));
    });
}

async function chamarApi(caminho, metodo, corpo) {
    try {
        return await apiFetch(caminho, {
            method: metodo,
            body: corpo ? JSON.stringify(corpo) : undefined
        });
    } catch (erro) {
        if (erro?.sessaoExpirada) return { ok: false, status: 401, dados: null };
        return { ok: false, status: 0, dados: null };
    }
}

async function carregarInformacoesUsuario() {
    const resposta = await chamarApi('/usuarios/informacoes_usuario', 'GET');
    if (!resposta.ok || !resposta.dados?.[0]) {
        if (resposta.status !== 401) console.error('Não foi possível carregar os dados do usuário.', resposta);
        return;
    }

    const usuario = resposta.dados[0];
    perfil.nome = usuario.nome || '';
    perfil.email = usuario.email || '';
    salvar(CHAVE_PERFIL, perfil);
    renderizarPerfil();
}

function abrirModalNome() {
    porId('novo-nome').value = perfil.nome || '';
    porId('senha-nome').value = '';
    mostrarMensagem('erro-nome', '');
    porId('modal-nome').showModal();
    porId('novo-nome').focus();
}

async function salvarNome(evento) {
    evento.preventDefault();
    const nome = porId('novo-nome').value.trim();
    const senha = porId('senha-nome').value;

    if (!nome) return mostrarMensagem('erro-nome', 'O nome não pode ficar vazio.');
    if (!senha) return mostrarMensagem('erro-nome', 'Informe sua senha atual para confirmar a alteração.');

    const botao = porId('form-nome').querySelector('button[type="submit"]');
    botao.disabled = true;
    const resposta = await chamarApi('/usuarios/editar_conta', 'POST', {
        nome,
        email: perfil.email,
        senha
    });
    botao.disabled = false;

    if (!resposta.ok) return mostrarMensagem('erro-nome', mensagemDaResposta(resposta, resposta.status === 0 ? 'Não foi possível conectar ao servidor.' : 'Não foi possível alterar o nome.'));

    perfil.nome = nome;
    salvar(CHAVE_PERFIL, perfil);
    renderizarPerfil();
    porId('modal-nome').close();
}

function abrirModalEmail() {
    porId('novo-email').value = perfil.email || '';
    porId('senha-email').value = '';
    mostrarMensagem('erro-email', '');
    porId('modal-email').showModal();
    porId('novo-email').focus();
}

async function salvarEmail(evento) {
    evento.preventDefault();
    const email = porId('novo-email').value.trim();
    const senha = porId('senha-email').value;

    if (!email || !porId('novo-email').checkValidity()) return mostrarMensagem('erro-email', 'Informe um e-mail válido.');
    if (!senha) return mostrarMensagem('erro-email', 'Informe sua senha atual para confirmar a alteração.');

    const botao = porId('form-email').querySelector('button[type="submit"]');
    botao.disabled = true;
    const resposta = await chamarApi('/usuarios/editar_conta', 'POST', {
        nome: perfil.nome,
        email,
        senha
    });
    botao.disabled = false;

    if (!resposta.ok) {
        const padrao = resposta.status === 409 ? 'Este e-mail já está cadastrado em outra conta.' : (resposta.status === 0 ? 'Não foi possível conectar ao servidor.' : 'Não foi possível alterar o e-mail.');
        return mostrarMensagem('erro-email', mensagemDaResposta(resposta, padrao));
    }

    perfil.email = email;
    salvar(CHAVE_PERFIL, perfil);
    renderizarPerfil();
    porId('modal-email').close();
}

function reduzirImagem(arquivo, callback) {
    const leitor = new FileReader();
    leitor.onload = () => {
        const imagem = new Image();
        imagem.onload = () => {
            const lado = Math.min(imagem.width, imagem.height);
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 256;
            canvas.getContext('2d').drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, 256, 256);
            callback(canvas.toDataURL('image/jpeg', 0.85));
        };
        imagem.onerror = () => mostrarMensagem('erro-foto', 'Não foi possível ler essa imagem.');
        imagem.src = leitor.result;
    };
    leitor.readAsDataURL(arquivo);
}

function escolherFoto() {
    const campo = porId('arquivo-foto');
    const arquivo = campo.files[0];
    if (!arquivo) return;

    if (!arquivo.type.startsWith('image/')) mostrarMensagem('erro-foto', 'Escolha um arquivo de imagem.');
    else if (arquivo.size > TAMANHO_MAXIMO_FOTO) mostrarMensagem('erro-foto', 'A imagem deve ter no máximo 5 MB.');
    else {
        mostrarMensagem('erro-foto', '');
        reduzirImagem(arquivo, foto => {
            perfil.foto = foto;
            salvar(CHAVE_PERFIL, perfil);
            renderizarPerfil();
        });
    }
    campo.value = '';
}

function abrirModalSenha() {
    porId('form-senha').reset();
    mostrarMensagem('erro-senha', '');
    mostrarMensagem('aviso-senha', '');
    alternarVisibilidadeSenhas();
    porId('modal-senha').showModal();
    porId('senha-atual').focus();
}

function alternarVisibilidadeSenhas() {
    const tipo = porId('mostrar-senhas').checked ? 'text' : 'password';
    ['senha-atual', 'senha-nova', 'senha-confirmacao'].forEach(id => { porId(id).type = tipo; });
}

async function alterarSenha(evento) {
    evento.preventDefault();
    const atual = porId('senha-atual').value;
    const nova = porId('senha-nova').value;
    const confirmacao = porId('senha-confirmacao').value;

    mostrarMensagem('aviso-senha', '');
    if (!atual || !nova || !confirmacao) return mostrarMensagem('erro-senha', 'Preencha todos os campos.');
    if (nova.length < 8) return mostrarMensagem('erro-senha', 'A nova senha deve ter pelo menos 8 caracteres.');
    if (nova !== confirmacao) return mostrarMensagem('erro-senha', 'A confirmação não é igual à nova senha.');
    if (nova === atual) return mostrarMensagem('erro-senha', 'A nova senha deve ser diferente da atual.');

    const botao = porId('form-senha').querySelector('button[type="submit"]');
    botao.disabled = true;
    const resposta = await chamarApi('/usuarios/editar_conta', 'POST', {
        nome: perfil.nome,
        email: perfil.email,
        senha: nova
    });
    botao.disabled = false;

    if (!resposta.ok) return mostrarMensagem('erro-senha', mensagemDaResposta(resposta, resposta.status === 0 ? 'Não foi possível conectar ao servidor.' : 'Não foi possível alterar a senha.'));

    porId('form-senha').reset();
    alternarVisibilidadeSenhas();
    porId('modal-senha').close();
    alert('Senha alterada com sucesso.');
}

function renderizarNotificacoes() {
    document.querySelectorAll('[data-notificacao]').forEach(botao => {
        botao.setAttribute('aria-checked', String(Boolean(notificacoes[botao.dataset.notificacao])));
    });
}

function alternarNotificacao(botao) {
    const chave = botao.dataset.notificacao;
    notificacoes[chave] = !notificacoes[chave];
    salvar(CHAVE_NOTIFICACOES, notificacoes);
    renderizarNotificacoes();
}

function abrirModalDesativar() {
    mostrarMensagem('aviso-desativar', '');
    porId('modal-desativar').showModal();
}

async function confirmarDesativacao() {
    const botao = porId('confirmar-desativar');
    botao.disabled = true;
    const resposta = await chamarApi('/usuarios/deletar_conta', 'DELETE', { confirmacao: 'confirmar' });
    botao.disabled = false;

    if (!resposta.ok) {
        return mostrarMensagem('aviso-desativar', mensagemDaResposta(resposta, resposta.status === 0 ? 'Não foi possível conectar ao servidor.' : 'Não foi possível desativar a conta.'));
    }

    porId('modal-desativar').close();
    alert('Conta desativada com sucesso. Você será desconectado.');
    sair();
}

function configurarEventos() {
    porId('botao-foto')?.addEventListener('click', () => porId('arquivo-foto').click());
    porId('icone-editar-foto')?.addEventListener('click', () => porId('arquivo-foto').click());
    porId('arquivo-foto')?.addEventListener('change', escolherFoto);

    porId('botao-alterar-nome')?.addEventListener('click', abrirModalNome);
    porId('form-nome')?.addEventListener('submit', salvarNome);
    porId('botao-alterar-email')?.addEventListener('click', abrirModalEmail);
    porId('form-email')?.addEventListener('submit', salvarEmail);

    porId('botao-alterar-senha')?.addEventListener('click', abrirModalSenha);
    porId('form-senha')?.addEventListener('submit', alterarSenha);
    porId('mostrar-senhas')?.addEventListener('change', alternarVisibilidadeSenhas);

    porId('botao-desativar')?.addEventListener('click', abrirModalDesativar);
    porId('confirmar-desativar')?.addEventListener('click', confirmarDesativacao);

    document.querySelectorAll('[data-notificacao]').forEach(botao => botao.addEventListener('click', () => alternarNotificacao(botao)));
    document.querySelectorAll('[data-fechar]').forEach(botao => botao.addEventListener('click', () => botao.closest('dialog').close()));
}

function iniciar() {
    perfil = ler(CHAVE_PERFIL, perfil);
    notificacoes = ler(CHAVE_NOTIFICACOES, notificacoes);
    renderizarPerfil();
    renderizarNotificacoes();
    configurarEventos();
    carregarInformacoesUsuario();
}

document.addEventListener('DOMContentLoaded', iniciar);
