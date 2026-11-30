const COR_VERDE = "#22C55E";
const COR_AMARELA = "#FBBF24";
const COR_VERMELHA = "#EF4444";
const COR_AZUL = "#03C8FF";

const CORES_MAPA = ["#142235", "#1D3B63", "#2875A8", "#F5C542", "#FF6B6B"];
const CORES_TEXTO_MAPA = ["#99add8", "#E6EBF5", "#FFFFFF", "#2A2000", "#2A0505"];

// Qual aba abre primeiro: "dias" (mapa de calor) ou "semanas" (gráfico de barras)
const ABA_INICIAL = "dias";

// Open-Meteo (previsão do tempo, sem chave). Mesmo local padrão do script de monitoramento: São Paulo.
const LATITUDE_CLIMA = -23.55;
const LONGITUDE_CLIMA = -46.63;
const CALOR_MAXIMO = 35;          // °C: máxima do dia acima disso mostra o sol (☀️)
const CHUVA_PROBABILIDADE = 50;  // %: chance de chuva a partir daqui mostra a gota (💧)

let grafico = null;
let resultado = null;
let usandoDadosSimulados = false;
let motivoSimulado = "";

document.addEventListener("DOMContentLoaded", iniciar);

function configurarMenuLateral() {
    const botao = document.getElementById("btn-hamburguer");
    const menu = document.getElementById("sidebar");
    const fundo = document.getElementById("sidebar-overlay");

    if (!botao || !menu || !fundo) return;

    function alternarMenu() {
        menu.classList.toggle("-translate-x-full");
        fundo.classList.toggle("hidden");
    }

    botao.addEventListener("click", alternarMenu);
    fundo.addEventListener("click", alternarMenu);
}

async function iniciar() {
    configurarMenuLateral();

    if (!exigirGerente()) return;

    carregarNomeDoUsuario();
    configurarAbas();

    try {
        const dados = await carregarDados();
        resultado = calcularPrevisoes(dados, dados.dataReferencia ? new Date(dados.dataReferencia) : new Date());

        mostrarReferencia(resultado);
        mostrarCards(resultado);
        mostrarMapaDeCalor(resultado, undefined);
        mostrarTabela(resultado);
        mostrarExplicacao(resultado);
        trocarVisao(ABA_INICIAL);
        carregarClima(resultado);
    } catch (erro) {
        if (erro.sessaoExpirada) return;
        console.error(erro);
        alert("Não foi possível carregar os dados das previsões.");
    }
}

// Tenta o banco (back-end). Se falhar ou vier vazio, usa o JSON simulado e guarda o motivo.
async function carregarDados() {
    try {
        const resposta = await apiFetch("/previsoes/chamados", { method: "GET" });
        const temChamados = resposta.dados && Array.isArray(resposta.dados.chamados) && resposta.dados.chamados.length > 0;

        if (resposta.ok && temChamados) {
            usandoDadosSimulados = false;
            return resposta.dados;
        }

        if (resposta.ok) {
            motivoSimulado = "o banco não tem chamados no período analisado (últimas 8 semanas)";
        } else {
            motivoSimulado = "o back-end respondeu com erro " + resposta.status;
        }
    } catch (erro) {
        if (erro.sessaoExpirada) throw erro;
        motivoSimulado = "não foi possível conectar ao back-end";
    }

    console.warn("Previsões usando dados simulados: " + motivoSimulado);
    const resposta = await fetch("./previsoes-dados.json");
    usandoDadosSimulados = true;
    return await resposta.json();
}

function carregarNomeDoUsuario() {
    apiFetch("/usuarios/informacoes_usuario", { method: "GET" })
        .then(function (resposta) {
            const nome = resposta.dados[0].nome;
            document.getElementById("nome_title").textContent = nome;
            document.getElementById("foto_usuario").textContent = nome[0];
        })
        .catch(function (erro) {
            console.log("Não foi possível carregar o nome do usuário.", erro);
        });
}

function escapar(texto) {
    return String(texto)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function dataCurta(data) {
    const dia = String(data.getDate()).padStart(2, "0");
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    return dia + "/" + mes;
}

// aaaa-mm-dd (formato que a Open-Meteo pede)
function dataIso(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    return ano + "-" + mes + "-" + dia;
}

function formatarHoras(horas) {
    if (!(horas > 0)) return "—";

    const minutosTotais = Math.round(horas * 60);
    const h = Math.floor(minutosTotais / 60);
    const m = minutosTotais % 60;

    if (h === 0) return m + " min";
    if (m === 0) return h + "h";
    return h + "h " + m + "min";
}

function horasInteiras(horas) {
    return Math.round(horas) + "h";
}


// ---------- cabeçalho ----------

function mostrarReferencia(r) {
    const fimSemana = somarDias(r.proximaSemana, 6);
    const origem = usandoDadosSimulados ? "dados simulados" : "dados do banco";

    document.getElementById("referencia").textContent =
        "Próxima semana: " + dataCurta(r.proximaSemana) + " a " + dataCurta(fimSemana) + " · " + origem;

    const aviso = document.getElementById("aviso-simulado");
    if (usandoDadosSimulados) {
        aviso.textContent = "Dados simulados: " + motivoSimulado + ".";
        aviso.hidden = false;
    }
}


// ---------- botão Dias | Semanas ----------

function configurarAbas() {
    const botoes = document.querySelectorAll(".aba");
    for (let i = 0; i < botoes.length; i++) {
        botoes[i].addEventListener("click", function () {
            trocarVisao(botoes[i].dataset.visao);
        });
    }
}

function textoSubtitulo(visao) {
    if (!resultado) return "";

    if (visao === "dias") {
        const fimSemana = somarDias(resultado.proximaSemana, 6);
        return "Distribuição esperada de " + dataCurta(resultado.proximaSemana) + " a " + dataCurta(fimSemana) +
            " (padrão das últimas 8 semanas)";
    }
    return "Alertas por semana: as 4 últimas e as 3 próximas, com a tendência da regressão linear";
}

function trocarVisao(visao) {
    const mostrarDias = visao === "dias";

    document.getElementById("visao-dias").hidden = !mostrarDias;
    document.getElementById("visao-semanas").hidden = mostrarDias;
    document.getElementById("aba-dias").setAttribute("aria-selected", mostrarDias ? "true" : "false");
    document.getElementById("aba-semanas").setAttribute("aria-selected", mostrarDias ? "false" : "true");
    document.getElementById("subtitulo-previsoes").textContent = textoSubtitulo(visao);

    // o gráfico só é criado quando a aba aparece (um canvas escondido nasce com tamanho zero)
    if (!mostrarDias && resultado) {
        if (!grafico) mostrarGrafico(resultado);
        grafico.resize();
    }
}


// ---------- cartões ----------

function criarCard(titulo, valor, detalhe, rodape, cor, dica, tamanhoValor) {
    let linhaRodape = "";
    if (rodape) {
        linhaRodape = `<p class="mt-1 text-[11px] text-white/50 truncate">${rodape}</p>`;
    }

    // nomes de empresa são longos: usam letra menor e podem quebrar em duas linhas
    const estiloValor = tamanhoValor === "nome" ? "text-lg leading-tight break-words" : "text-3xl truncate";

    return `
        <article class="rounded-xl border border-white/10 bg-[#0D1924] p-4 min-w-0" title="${dica || ""}">
            <p class="text-[11px] font-bold uppercase tracking-wider text-white/60 truncate">${titulo}</p>
            <p class="mt-2 ${estiloValor} font-bold" style="color:${cor};">${valor}</p>
            <p class="mt-1 text-[11px] truncate" style="color:${cor};">${detalhe}</p>
            ${linhaRodape}
        </article>
    `;
}

function mostrarCards(r) {
    // 1) alertas previstos
    const faixa = "Faixa estimada: " + r.previsao.minimo + " a " + r.previsao.maximo;

    // 2) carga da equipe, com a meta e o limite
    let valorCarga = "—";
    let textoCarga = "Sem analistas cadastrados";
    let corCarga = COR_AZUL;
    let dicaCarga = "";

    if (r.quantidadeAnalistas > 0 && r.tempoMedioGeral === 0) {
        textoCarga = "Sem chamados concluídos para estimar";
    } else if (r.capacidadeHoras > 0) {
        valorCarga = r.carga + "%";
        dicaCarga = horasInteiras(r.esforcoTotalHoras) + " de trabalho previstas para " + horasInteiras(r.capacidadeHoras) +
            " de capacidade (" + r.quantidadeAnalistas + " analistas × " + HORAS_SEMANA_POR_ANALISTA + "h)";

        if (r.carga > LIMITE_CARGA) {
            corCarga = COR_VERMELHA;
            textoCarga = "Acima do limite da equipe";
        } else if (r.carga > META_CARGA) {
            corCarga = COR_AMARELA;
            textoCarga = "Acima da meta, dentro do limite";
        } else {
            corCarga = COR_VERDE;
            textoCarga = "Dentro da meta";
        }
    }
    const metaCarga = "Meta: até " + META_CARGA + "% · limite: " + LIMITE_CARGA + "%";

    // 3) variação em relação à última semana completa
    let valorVariacao = "—";
    let textoVariacao = "Sem semana anterior para comparar";
    let corVariacao = COR_AZUL;
    if (r.variacao !== null) {
        valorVariacao = (r.variacao > 0 ? "+" : "") + r.variacao + "%";
        textoVariacao = r.semanaAnterior + " → " + r.previsao.valor + " alertas";
        if (r.variacao >= 15) corVariacao = COR_VERMELHA;
        else if (r.variacao > 0) corVariacao = COR_AMARELA;
        else corVariacao = COR_VERDE;
    }

    // 4) empresa com maior esforço (alertas previstos × tempo médio)
    let nomeEmpresa = "—";
    let textoEmpresa = "Sem dados suficientes";
    const e = r.empresaMaiorEsforco;
    if (e && e.esforcoHoras > 0) {
        nomeEmpresa = escapar(e.empresa);
        textoEmpresa = e.alertasPrevistos + " alertas × " + formatarHoras(e.tempoMedioHoras) + " = " + formatarHoras(e.esforcoHoras);
    }

    document.getElementById("cards").innerHTML =
        criarCard("Alertas previstos", r.previsao.valor, "para a próxima semana", faixa, COR_AZUL, "", "") +
        criarCard("Carga da equipe", valorCarga, textoCarga, metaCarga, corCarga, dicaCarga, "") +
        criarCard("Variação de chamados", valorVariacao, textoVariacao, "vs. última semana completa", corVariacao, "", "") +
        criarCard("Maior esforço previsto", nomeEmpresa, textoEmpresa, "", COR_AMARELA, "", "nome");
}


// ---------- mapa de calor (aba Dias) ----------

// Ícones que ficam ao lado do nome do dia: ☀️ calor forte e 💧 chuva
function iconesDoDia(clima, dia) {
    if (!clima || !clima[dia]) return "";

    const info = clima[dia];
    let html = "";

    if (info.maxima !== null && info.maxima > CALOR_MAXIMO) {
        html += `<span class="clima-dia" title="Máxima prevista de ${Math.round(info.maxima)} °C">☀️</span>`;
    }
    if (info.chove) {
        const chance = info.probabilidade !== null ? " (" + info.probabilidade + "% de chance)" : "";
        html += `<span class="clima-dia" title="Chuva prevista${chance}">💧</span>`;
    }
    return html;
}

// clima: undefined = ainda buscando | null = não deu para buscar | lista com 7 dias
function mostrarMapaDeCalor(r, clima) {
    const calor = r.calor;

    let html = `<div class="heatmap-grid">`;

    html += `<div></div>`;
    for (let faixa = 0; faixa < 6; faixa++) {
        html += `<div class="heatmap-label">${FAIXAS_HORARIO[faixa]}</div>`;
    }

    for (let dia = 0; dia < 7; dia++) {
        html += `<div class="heatmap-day"><span>${DIAS_DA_SEMANA[dia]}</span>${iconesDoDia(clima, dia)}</div>`;

        for (let faixa = 0; faixa < 6; faixa++) {
            const valor = calor.tabela[dia][faixa];

            const posicao = calor.maior > 0 ? valor / calor.maior : 0;
            const fundo = corNoDegrade(posicao);
            const texto = valor > 0 ? corDoTextoSobre(fundo) : CORES_TEXTO_MAPA[0];

            html += `<div class="heatmap-cell" style="background:${rgbParaCss(fundo)};color:${texto};">${valor}</div>`;
        }
    }
    html += `</div>`;

    document.getElementById("mapa-calor").innerHTML = html;
    mostrarLegendaMapa(calor.maior);
    document.getElementById("mapa-calor-clima").textContent = textoLegenda(clima);
}

// Uma legenda curta e direta
function textoLegenda(clima) {
    if (clima === undefined) return "Buscando a previsão do tempo...";
    if (clima === null) return "Previsão do tempo indisponível no momento.";

    let legenda = "☀️ máxima acima de " + CALOR_MAXIMO + " °C · 💧 chuva prevista · fonte: Open-Meteo";
    const algumAlerta = clima.some(function (info) {
        return info.chove || (info.maxima !== null && info.maxima > CALOR_MAXIMO);
    });
    if (!algumAlerta) legenda += " · sem alertas nesta semana";
    return legenda;
}

// Busca a previsão por dia da próxima semana: temperatura máxima e chance de chuva
async function buscarClima(inicio) {
    const fim = somarDias(inicio, 6);
    const url = "https://api.open-meteo.com/v1/forecast" +
        "?latitude=" + LATITUDE_CLIMA + "&longitude=" + LONGITUDE_CLIMA +
        "&daily=temperature_2m_max,precipitation_probability_max,precipitation_sum" +
        "&timezone=America%2FSao_Paulo" +
        "&start_date=" + dataIso(inicio) + "&end_date=" + dataIso(fim);

    try {
        const resposta = await fetch(url);
        if (!resposta.ok) return null;

        const diario = (await resposta.json()).daily;
        const dias = [];

        for (let i = 0; i < 7; i++) {
            const maxima = diario.temperature_2m_max[i];
            const chance = diario.precipitation_probability_max ? diario.precipitation_probability_max[i] : null;
            const milimetros = diario.precipitation_sum ? diario.precipitation_sum[i] : null;

            // se a API informar a chance de chuva, usamos ela; senão, olhamos os milímetros previstos
            let chove = false;
            if (chance !== null && chance !== undefined) chove = chance >= CHUVA_PROBABILIDADE;
            else if (milimetros !== null && milimetros !== undefined) chove = milimetros >= 1;

            dias.push({
                maxima: maxima === undefined ? null : maxima,
                probabilidade: chance === undefined ? null : chance,
                chove: chove
            });
        }
        return dias;
    } catch (erro) {
        console.warn("Não foi possível buscar a previsão do tempo.", erro);
        return null;
    }
}

async function carregarClima(r) {
    const clima = await buscarClima(r.proximaSemana);
    mostrarMapaDeCalor(r, clima);  // desenha de novo, agora com os ícones ao lado dos dias
}


const PARADAS_DEGRADE = [
    { ponto: 0, cor: CORES_MAPA[0] },
    { ponto: 0.2, cor: CORES_MAPA[1] },
    { ponto: 0.42, cor: CORES_MAPA[2] },
    { ponto: 0.6, cor: "#3DB8A0" },
    { ponto: 0.8, cor: CORES_MAPA[3] },
    { ponto: 1, cor: CORES_MAPA[4] }
];

function hexParaRgb(hex) {
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function rgbParaCss(rgb) {
    return "rgb(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ")";
}

function corNoDegrade(posicao) {
    const p = Math.min(1, Math.max(0, posicao));
    for (let i = 1; i < PARADAS_DEGRADE.length; i++) {
        const fim = PARADAS_DEGRADE[i];
        if (p <= fim.ponto) {
            const inicio = PARADAS_DEGRADE[i - 1];
            const t = (p - inicio.ponto) / (fim.ponto - inicio.ponto);
            const de = hexParaRgb(inicio.cor);
            const ate = hexParaRgb(fim.cor);
            return [0, 1, 2].map(function (c) { return Math.round(de[c] + (ate[c] - de[c]) * t); });
        }
    }
    return hexParaRgb(PARADAS_DEGRADE[PARADAS_DEGRADE.length - 1].cor);
}

function luminanciaRelativa(rgb) {
    const c = rgb.map(function (v) {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function corDoTextoSobre(rgb) {
    const lf = luminanciaRelativa(rgb);
    const contrasteBranco = 1.05 / (lf + 0.05);
    const contrasteEscuro = (lf + 0.05) / 0.05;
    return contrasteBranco >= contrasteEscuro ? "#FFFFFF" : "#000000";
}

function textoAlertas(quantidade) {
    return quantidade + (quantidade === 1 ? " alerta" : " alertas");
}

function mostrarLegendaMapa(maior) {
    const destino = document.getElementById("mapa-calor-legenda");
    if (!(maior > 0)) {
        destino.innerHTML = "";
        return;
    }

    const paradas = PARADAS_DEGRADE.map(function (parada) {
        return parada.cor + " " + Math.round(parada.ponto * 100) + "%";
    }).join(", ");

    destino.innerHTML = `
        <div class="legenda-vertical" role="img" aria-label="Escala de 0 a ${maior} alertas por período">
            <span>0</span>
            <div class="legenda-vertical-barra" style="background:linear-gradient(to bottom, ${paradas});"></div>
            <span>${maior}</span>
        </div>
    `;
}


// ---------- gráfico de barras (aba Semanas) ----------

function tamanhoBaseDaFonte() {
    return parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
}

// Desenha por cima do gráfico: o risco "Previsão →", o número em cima de cada barra e a etiqueta da capacidade
const ancoraPrevisao = {
    id: "ancoraPrevisao",
    afterDatasetsDraw(chart, args, opcoes) {
        if (!opcoes) return;
        const { ctx, chartArea, scales } = chart;
        const fonte = opcoes.fonte;
        const yCapacidade = opcoes.capacidade > 0 ? scales.y.getPixelForValue(opcoes.capacidade) : null;
        ctx.save();

        if (opcoes.indice >= 1) {
            const x = (scales.x.getPixelForValue(opcoes.indice - 1) + scales.x.getPixelForValue(opcoes.indice)) / 2;
            ctx.strokeStyle = "rgba(255, 255, 255, 0.97)";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(x, chartArea.top);
            ctx.lineTo(x, chartArea.bottom);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.font = "600 " + fonte + "px Poppins, sans-serif";
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            ctx.textAlign = "left";
            ctx.textBaseline = "top";
            ctx.fillText("Previsão →", x + 8, chartArea.top + 6);
        }

        if (opcoes.rotulos) {
            ctx.font = "700 " + Math.round(fonte * 1.1) + "px Poppins, sans-serif";
            ctx.textAlign = "center";
            opcoes.rotulos.forEach(function (rotulo) {
                const x = scales.x.getPixelForValue(rotulo.indice);
                const y = scales.y.getPixelForValue(rotulo.valor);
                const perto = yCapacidade !== null && Math.abs(y - yCapacidade) < 22;
                const abaixo = perto && y > yCapacidade;
                ctx.fillStyle = rotulo.cor;
                ctx.textBaseline = abaixo ? "top" : "bottom";
                ctx.fillText(String(rotulo.valor), x, abaixo ? y + 10 : y - 10);
            });
        }

        if (yCapacidade !== null) {
            const textoCapacidade = "Capacidade: " + Math.round(opcoes.capacidade);
            ctx.font = "600 " + fonte + "px Poppins, sans-serif";
            const larguraTexto = ctx.measureText(textoCapacidade).width;
            ctx.fillStyle = "rgba(13,25,36,0.92)";
            ctx.fillRect(chartArea.right - 8 - larguraTexto - 6, yCapacidade - 5 - (fonte + 3), larguraTexto + 12, fonte + 7);
            ctx.fillStyle = "#FCA5A5";
            ctx.textAlign = "right";
            ctx.textBaseline = "bottom";
            ctx.fillText(textoCapacidade, chartArea.right - 8, yCapacidade - 5);
        }
        ctx.restore();
    }
};

function mostrarGrafico(r) {
    const fonte = Math.round(tamanhoBaseDaFonte() * 0.8);
    const nomesDasSemanas = [];
    const alertasReais = [];
    const alertasPrevistos = [];
    const linhaCapacidade = [];
    const linhaTendencia = [];
    const faixas = [];
    const rotulos = [];
    const capacidadeSemanal = r.capacidadeAlertas;

    for (let i = 0; i < r.semanasGrafico.length; i++) {
        const semana = r.semanasGrafico[i];
        nomesDasSemanas.push(semana.tipo === "atual" ? [dataCurta(semana.inicio), "em andamento"] : dataCurta(semana.inicio));
        linhaCapacidade.push(capacidadeSemanal > 0 ? Math.round(capacidadeSemanal * 10) / 10 : null);
        linhaTendencia.push(semana.tendencia);
        alertasReais.push(semana.tipo === "historico" ? semana.valor : null);
        alertasPrevistos.push(semana.tipo === "previsao" ? semana.valor : null);

        if (semana.tipo === "previsao") {
            faixas.push({ minimo: semana.minimo, maximo: semana.maximo });
            rotulos.push({ indice: i, valor: semana.valor, cor: COR_AZUL });
        } else {
            faixas.push(null);
            if (semana.tipo === "historico") {
                rotulos.push({ indice: i, valor: semana.valor, cor: "#FFFFFF" });
            }
        }
    }

    const indicePrimeiraPrevisao = r.semanasGrafico.findIndex(function (semana) { return semana.tipo === "previsao"; });

    if (grafico) grafico.destroy();

    const corDoTexto = "rgba(255, 255, 255, 0.96)";

    grafico = new Chart(document.getElementById("grafico-previsao"), {
        type: "bar",
        data: {
            labels: nomesDasSemanas,
            datasets: [
                { label: "Alertas reais", data: alertasReais, backgroundColor: "#3B82F6", borderRadius: 4, order: 1, grouped: false },
                { label: "Alertas previstos", data: alertasPrevistos, backgroundColor: COR_AZUL, borderRadius: 4, order: 1, grouped: false },
                {
                    type: "line",
                    label: "Capacidade da equipe",
                    data: linhaCapacidade,
                    borderColor: COR_VERMELHA,
                    backgroundColor: COR_VERMELHA,
                    borderWidth: 2,
                    borderDash: [10, 5],
                    pointRadius: 0,
                    tension: 0,
                    order: 0
                },
                {
                    type: "line",
                    label: "Tendência (regressão linear)",
                    data: linhaTendencia,
                    borderColor: "#FFFFFF",
                    backgroundColor: "#FFFFFF",
                    borderWidth: 2.5,
                    pointRadius: 3,
                    pointBackgroundColor: "#FFFFFF",
                    tension: 0,
                    order: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: "rgb(255, 255, 255)",
                        font: { size: fonte },
                        padding: 12,
                        usePointStyle: true,
                        boxHeight: 8,
                        pointStyleWidth: 26,
                        sort: function (a, b) { return a.datasetIndex - b.datasetIndex; },
                        generateLabels: function (instancia) {
                            const itens = Chart.defaults.plugins.legend.labels.generateLabels(instancia);
                            itens.forEach(function (item) {
                                const serie = instancia.data.datasets[item.datasetIndex];
                                item.pointStyle = serie.type === "line" ? "line" : "rect";
                                item.lineDash = serie.borderDash || [];
                                if (serie.type === "line") {
                                    item.strokeStyle = serie.borderColor;
                                    item.lineWidth = serie.borderWidth;
                                }
                            });
                            return itens;
                        }
                    }
                },
                ancoraPrevisao: { indice: indicePrimeiraPrevisao, capacidade: capacidadeSemanal, rotulos: rotulos, fonte: fonte },
                tooltip: {
                    callbacks: {
                        label: function (item) {
                            if (item.datasetIndex === 1) {
                                const faixa = faixas[item.dataIndex];
                                return "Alertas previstos: " + item.formattedValue + (faixa ? " (faixa estimada " + faixa.minimo + " a " + faixa.maximo + ")" : "");
                            }
                            if (item.datasetIndex === 2) {
                                return "Capacidade da equipe: " + item.formattedValue + " alertas por semana";
                            }
                            if (item.datasetIndex === 3) {
                                return "Tendência: " + item.formattedValue + " alertas";
                            }
                            return item.dataset.label + ": " + item.formattedValue;
                        }
                    }
                }
            },
            scales: {
                x: { ticks: { color: corDoTexto, font: { size: fonte } }, grid: { display: false } },
                y: {
                    beginAtZero: true,
                    grace: "14%",
                    ticks: { color: corDoTexto, precision: 0, font: { size: fonte } },
                    grid: { color: "rgba(255, 255, 255, 0.14)" }
                }
            }
        },
        plugins: [ancoraPrevisao]
    });
}


// ---------- tabela de empresas (ordenada pelo risco de SLA) ----------

const NOMES_RISCO = { alto: "Alto", medio: "Médio", baixo: "Baixo", semdados: "Sem dados" };

function mostrarTabela(r) {
    const destino = document.getElementById("tabela-empresas");

    if (r.empresas.length === 0) {
        destino.innerHTML = `<p class="text-[12px] text-white/60 py-2">Nenhuma empresa com contrato de SLA cadastrado.</p>`;
        return;
    }

    let linhas = "";
    for (let i = 0; i < r.empresas.length; i++) {
        const empresa = r.empresas[i];

        let selo = `<span class="risco semdados">Sem dados</span>`;
        if (!empresa.semTempo) {
            const dica = "Tempo estimado de " + formatarHoras(empresa.tempoEstimadoHoras) + " para um prazo de " + empresa.prazoHoras + "h";
            selo = `<span class="risco ${empresa.risco}" title="${dica}">${NOMES_RISCO[empresa.risco]} · ${empresa.usoDoPrazo}%</span>`;
        }

        linhas += `
            <tr>
                <td class="font-semibold">${escapar(empresa.empresa)}</td>
                <td class="text-center">${empresa.alertasPrevistos}</td>
                <td class="text-center">${formatarHoras(empresa.tempoMedioHoras)} / ${empresa.prazoHoras}h</td>
                <td class="text-center">${selo}</td>
            </tr>
        `;
    }

    destino.innerHTML = `
        <table>
            <thead>
                <tr>
                    <th>Empresa</th>
                    <th class="text-center">Alertas previstos</th>
                    <th class="text-center">Tempo médio / prazo</th>
                    <th class="text-center">Risco de SLA</th>
                </tr>
            </thead>
            <tbody>${linhas}</tbody>
        </table>
    `;
}

// Explica só a tabela: como o risco de SLA é calculado e por que a lista está nessa ordem
function mostrarExplicacao(r) {
    const destino = document.getElementById("explicacao");

    let exemplo = "";
    const primeira = r.empresas.length > 0 ? r.empresas[0] : null;
    if (primeira && !primeira.semTempo) {
        exemplo = " Ex.: " + escapar(primeira.empresa) + " usa " + primeira.usoDoPrazo + "% do prazo (" +
            formatarHoras(primeira.tempoEstimadoHoras) + " de " + primeira.prazoHoras + "h).";
    }

    destino.innerHTML =
        "<strong>Risco de SLA</strong> = tempo médio de resolução ÷ prazo do contrato (o tempo sobe se a equipe passar de " + LIMITE_CARGA + "% de carga). " +
        "<strong>Alto</strong>: passou do prazo · <strong>Médio</strong>: " + RISCO_MEDIO + "% a " + RISCO_ALTO + "% · <strong>Baixo</strong>: até " + RISCO_MEDIO + "%. " +
        "A lista começa pelo maior percentual." + exemplo;
}
