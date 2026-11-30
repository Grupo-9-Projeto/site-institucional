document.addEventListener('DOMContentLoaded', () => {
    if (!exigirAnalista()) return;

    const btnHamburguer = document.getElementById('btn-hamburguer');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');

    function toggleMenu() {
        if (!sidebar || !overlay) return;
        sidebar.classList.toggle('-translate-x-full');
        overlay.classList.toggle('hidden');
    }

    if (btnHamburguer && overlay) {
        btnHamburguer.addEventListener('click', toggleMenu);
        overlay.addEventListener('click', toggleMenu);
    }

    carregarEquipamentosEmpresa();
    carregarInformacoesUsuario();
});
async function chamarApi(caminho, metodo, corpo) {
    try {
        return await apiFetch(caminho, {
            method: metodo,
            body: corpo ? JSON.stringify(corpo) : undefined
        });
    } catch (erro) {
        if (erro && erro.sessaoExpirada) {
            return { ok: false, status: 401, dados: null };
        }
        return { ok: false, status: 0, dados: null };
    }
}

async function carregarEquipamentosEmpresa() {
    const container = document.getElementById('equipamentos-container');

    const empresaId = pegarIdDaUrl();

    // Sem empresa na URL não há o que mostrar: volta para a home
    if (!empresaId) {
        window.location.href = './home.html';
        return;
    }

    const empresas = await chamarApi("/joao/equipamentos_empresa", "POST", {
        id_empresa: empresaId
    })

    if (!empresas.ok || !Array.isArray(empresas.dados)) return;

    const resposta = empresas.dados;

    // Caso a empresa não possua equipamentos
    if (resposta.length === 0) {
        container.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-8 text-white/50">
                    Nenhum equipamento encontrado para esta empresa.
                </td>
            </tr>
        `;

        document.getElementById('empresa-titulo').textContent = 'Empresa';
        document.getElementById('empresa-nome-breadcrumb').textContent = 'Empresa';

        document.getElementById('empresa-subtitulo').textContent =
            '0 equipamentos vinculados';

        return;
    }

    // Atualiza o nome da empresa
    const nomeEmpresa = resposta[0].nome_fantasia;

    document.getElementById('empresa-titulo').textContent = nomeEmpresa;

    document.getElementById('empresa-nome-breadcrumb').textContent = nomeEmpresa;

    // Atualiza a quantidade de equipamentos
    document.getElementById('empresa-subtitulo').textContent =
        `${resposta.length} equipamentos vinculados`;

    // Limpa a tabela
    container.innerHTML = '';

    // Cria uma linha para cada equipamento
    resposta.forEach(item => {
        const online = item.status.toLowerCase() === 'ativo';

        const corConexao = online
            ? 'bg-green-500'
            : 'bg-gray-500';

        const textoConexao = online
            ? 'text-green-500'
            : 'text-gray-500';

        const ultimoAlerta = item.ultimo_alerta || 'Nenhum alerta';

        const dataAlerta = item.data_alerta || '';

        const linha = document.createElement('tr');

        linha.className = `
            h-[75px]
            border-b border-white/10
            last:border-b-0
            transition-colors duration-200
            hover:bg-white/5
            cursor-pointer
        `;

        
        linha.addEventListener('click', () => {
            direcionarPaginaDetalhesEquipamentos(item);
        });

        linha.innerHTML = `

            <!-- Equipamento -->
            <td class="py-3 px-4 whitespace-nowrap">
                <div class="flex items-center gap-10">

                    <span class="w-2 h-2 rounded-full ${corConexao} shrink-0"></span>

                    <span class="text-cyan-400 font-bold">
                        ${item.endereco_mac}
                    </span>

                </div>
            </td>

            <!-- Categoria -->
            <td class="py-3 px-4 text-white/80 whitespace-nowrap">
                ${item.categoria}
            </td>

            <!-- Status -->
            <td class="py-3 px-4 whitespace-nowrap">
                <span class="inline-block min-w-[150px] rounded bg-cyan-500/10 px-3 py-1 text-cyan-400 font-semibold text-xs">
                    ${item.status}
                </span>
            </td>

            <!-- Conexão -->
            <td class="py-3 px-4 whitespace-nowrap">
                <span class="${textoConexao} font-semibold">
                    ${item.status}
                </span>
            </td>

            <!-- Último alerta -->
            <td class="py-3 px-4">
                <div class="flex items-start gap-2">

                    ${item.ultimo_alerta && item.ultimo_alerta !== 'Nenhum alerta'
                        ? '<span class="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0"></span>'
                        : '<span class="w-2 h-2 rounded-full bg-green-500 mt-1.5 shrink-0"></span>'
                    }

                    <div class="flex flex-col gap-1">

                        <span class="text-white/90 text-sm">
                            ${ultimoAlerta}
                        </span>

                        <span class="text-white/40 text-[10px]">
                            ${dataAlerta}
                        </span>

                    </div>

                </div>
            </td>
        `;

        container.appendChild(linha);
    });
}

async function carregarInformacoesUsuario() {
    let nome_title = document.getElementById("nome_title");
    let foto = document.getElementById("foto_usuario");

    const resposta = await chamarApi("/usuarios/informacoes_usuario", "GET");

    if (!resposta.ok || !Array.isArray(resposta.dados) || !resposta.dados[0]) return;

    nome_title.textContent = resposta.dados[0].nome;
    foto.textContent = resposta.dados[0].nome[0]
}

function direcionarPaginaDetalhesEquipamentos(dados) {
    window.location.href = `../equipamento.html?idEmpresa=${dados.id_empresa}&idEquipamento=${dados.id_dispositivo}`;
}

function pegarIdDaUrl() {
    const parametros = new URLSearchParams(window.location.search);
    const id = Number(parametros.get("idEmpresa"));

    return id || 0;
}
