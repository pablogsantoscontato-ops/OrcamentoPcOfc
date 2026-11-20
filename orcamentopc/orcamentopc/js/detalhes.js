        // ============================================================
        // CARREGAR DADOS
        // ============================================================

        let dados = null;
        let linhas = [];
        let contadorId = 0;
        let todosMarcados = false;

        function carregarDados() {
            const raw = localStorage.getItem('orcamento_pc_atual');
            if (!raw) {
                return false;
            }
            try {
                const parsed = JSON.parse(raw);
                dados = parsed;
                linhas = parsed.linhas.map((l, index) => {
                    if (!l.id) {
                        l.id = contadorId++;
                    } else {
                        contadorId = Math.max(contadorId, l.id + 1);
                    }
                    if (l.selecionado === undefined) {
                        l.selecionado = false;
                    }
                    return l;
                });
                return true;
            } catch (e) {
                console.error('Erro ao carregar dados:', e);
                return false;
            }
        }

        function salvarDados() {
            if (dados) {
                dados.linhas = linhas;
                localStorage.setItem('orcamento_pc_atual', JSON.stringify(dados));
                const historico = JSON.parse(localStorage.getItem('orcamento_pc_historico') || '[]');
                const index = historico.findIndex(h => h.id === dados.id);
                if (index !== -1) {
                    historico[index] = dados;
                    localStorage.setItem('orcamento_pc_historico', JSON.stringify(historico));
                }
            }
        }

        // ============================================================
        // RENDER
        // ============================================================

        function renderizarDetalhes() {
            const container = document.getElementById('conteudoDetalhes');

            if (!dados || !linhas || linhas.length === 0) {
                container.innerHTML = `
                            <div class="empty-state">
                                <span class="icon">📭</span>
                                <h3>Nenhum orçamento encontrado</h3>
                                <p>Volte ao início e crie um orçamento primeiro.</p>
                                <br />
                                <button class="btn btn-primary" onclick="voltarIndex()">🏠 Ir para o Início</button>
                            </div>
                        `;
                document.getElementById('dataOrcamento').textContent = 'Sem dados';
                atualizarSelecionadosCount();
                atualizarBotaoToggle();
                return;
            }

            const total = dados.total || linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) || 1), 0);
            const orcamento = dados.orcamentoMaximo || 0;
            const sobrou = orcamento - total;
            const passou = total - orcamento;

            if (dados.data) {
                const dt = new Date(dados.data);
                document.getElementById('dataOrcamento').textContent = dt.toLocaleDateString('pt-BR') + ' ' + dt.toLocaleTimeString(
                    'pt-BR');
            } else {
                document.getElementById('dataOrcamento').textContent = new Date().toLocaleDateString('pt-BR');
            }

            let html = `
                        <div class="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th style="width:30px; min-width:30px;">#</th>
                                        <th style="width:30px; min-width:30px;">
                                            <input type="checkbox" id="selectAll" onchange="toggleAllCheckboxes()" />
                                        </th>
                                        <th style="min-width:100px;">Categoria</th>
                                        <th style="min-width:100px;">Marca</th>
                                        <th style="min-width:110px;">Modelo/Nome</th>
                                        <th style="min-width:100px;">Compatibilidade</th>
                                        <th style="min-width:80px;">Garantia</th>
                                        <th style="min-width:100px;">Loja</th>
                                        <th style="min-width:200px;">Link</th>
                                        <th style="min-width:60px;">RGB</th>
                                        <th style="min-width:60px;">Cor</th>
                                        <th style="min-width:70px;">Qtd</th>
                                        <th style="min-width:80px;">Valor R$</th>
                                        <th style="min-width:80px;">Prioridade</th>
                                        <th style="min-width:80px;">Status</th>
                                        <th style="min-width:80px;">Data Compra</th>
                                        <th style="min-width:70px;">Compatível?</th>
                                        <th style="min-width:200px;">Observações</th>
                                        <th style="width:90px; min-width:90px;">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                        `;

            linhas.forEach((l, index) => {
                const num = index + 1;
                const checked = l.selecionado ? 'checked' : '';

                let linkHtml = '';
                if (l.link && l.link.trim() !== '') {
                    linkHtml =
                        `<div class="campo-detalhe-link"><a href="${escapeHtml(l.link)}" target="_blank">${escapeHtml(l.link)}</a></div>`;
                } else {
                    linkHtml = `<div class="campo-detalhe">—</div>`;
                }

                html += `
                            <tr class="${l.selecionado ? 'selecionado' : ''}">
                                <td style="text-align:center; font-weight:600; color:var(--text-muted);">${num}</td>
                                <td class="checkbox-cell">
                                    <input type="checkbox" class="linha-checkbox" data-id="${l.id}" ${checked} onchange="toggleLinha(${l.id})" />
                                </td>
                                <td><div class="campo-detalhe">${escapeHtml(l.categoria || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.marca || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.modelo || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.compatibilidade || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.garantia || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.loja || '-')}</div></td>
                                <td>${linkHtml}</td>
                                <td><div class="campo-detalhe">${escapeHtml(l.rgb || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.cor || '-')}</div></td>
                                <td><div class="campo-detalhe">${l.quantidade || 1}</div></td>
                                <td><div class="campo-detalhe">R$ ${(parseFloat(l.valor) || 0).toFixed(2)}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.prioridade || '-')}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.status || '-')}</div></td>
                                <td><div class="campo-detalhe">${l.dataCompra ? new Date(l.dataCompra).toLocaleDateString('pt-BR') : '-'}</div></td>
                                <td><div class="campo-detalhe">${escapeHtml(l.compativel || '-')}</div></td>
                                <td><div class="campo-detalhe" style="max-width:200px; word-break:break-word;">${escapeHtml(l.observacoes || '-')}</div></td>
                                <td>
                                    <div class="row-actions">
                                        <button class="btn btn-danger btn-sm" onclick="excluirLinha(${l.id})">✕</button>
                                    </div>
                                </td>
                            </tr>
                        `;
            });

            html += `
                                </tbody>
                            </table>
                        </div>

                        <div style="margin-top:20px; padding-top:20px; border-top:2px solid var(--border-color);">
                            <div class="resumo-grid">
                                <div class="resumo-item">
                                    <div class="label">Total de Componentes</div>
                                    <div class="valor">${linhas.length}</div>
                                </div>
                                <div class="resumo-item">
                                    <div class="label">Orçamento Máximo</div>
                                    <div class="valor">R$ ${orcamento.toFixed(2)}</div>
                                </div>
                                <div class="resumo-item">
                                    <div class="label">Total Atual</div>
                                    <div class="valor ${total > orcamento ? 'negativo' : total <= orcamento * 0.8 ? 'positivo' : 'neutro'}">R$ ${total.toFixed(2)}</div>
                                </div>
                                <div class="resumo-item">
                                    <div class="label">Sobrou</div>
                                    <div class="valor ${sobrou >= 0 ? 'positivo' : 'negativo'}">${sobrou >= 0 ? '✅' : '❌'} R$ ${sobrou >= 0 ? sobrou.toFixed(2) : '0,00'}</div>
                                </div>
                                <div class="resumo-item">
                                    <div class="label">Passou</div>
                                    <div class="valor ${passou > 0 ? 'negativo' : 'positivo'}">${passou > 0 ? '❌' : '✅'} R$ ${passou > 0 ? passou.toFixed(2) : '0,00'}</div>
                                </div>
                            </div>
                        </div>
                        `;

            container.innerHTML = html;
            atualizarSelectAll();
            atualizarSelecionadosCount();
            atualizarBotaoToggle();
        }

        function escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        // ============================================================
        // FUNÇÕES DE MANIPULAÇÃO
        // ============================================================

        function toggleLinha(id) {
            const linha = linhas.find(l => l.id === id);
            if (linha) {
                linha.selecionado = !linha.selecionado;
                salvarDados();
                renderizarDetalhes();
            }
        }

        function toggleAllCheckboxes() {
            const checked = document.getElementById('selectAll').checked;
            linhas.forEach(l => l.selecionado = checked);
            salvarDados();
            renderizarDetalhes();
        }

        function atualizarSelectAll() {
            const allChecked = linhas.length > 0 && linhas.every(l => l.selecionado);
            const el = document.getElementById('selectAll');
            if (el) el.checked = allChecked;
            todosMarcados = allChecked;
        }

        function atualizarSelecionadosCount() {
            const count = linhas.filter(l => l.selecionado).length;
            const el = document.getElementById('selecionadosCount');
            if (el) el.textContent = `${count} selecionados`;
        }

        function atualizarBotaoToggle() {
            const btn = document.getElementById('btnToggleTodos');
            const texto = document.getElementById('toggleTexto');
            const allSelected = linhas.length > 0 && linhas.every(l => l.selecionado);

            if (allSelected) {
                btn.classList.add('marcado');
                texto.textContent = 'Desmarcar Todos';
                btn.querySelector('.icon').textContent = '⬜';
            } else {
                btn.classList.remove('marcado');
                texto.textContent = 'Marcar Todos';
                btn.querySelector('.icon').textContent = '☑️';
            }
            todosMarcados = allSelected;
        }

        function alternarTodos() {
            if (linhas.length === 0) {
                showToast('⚠️', 'Nenhum item para marcar!');
                return;
            }

            const allSelected = linhas.every(l => l.selecionado);
            linhas.forEach(l => l.selecionado = !allSelected);
            salvarDados();
            renderizarDetalhes();

            if (allSelected) {
                showToast('⬜', 'Todos desmarcados!');
            } else {
                showToast('☑️', 'Todos marcados!');
            }
        }

        function excluirLinha(id) {
            if (!confirm('Excluir esta linha?')) return;
            linhas = linhas.filter(l => l.id !== id);
            salvarDados();
            renderizarDetalhes();
            showToast('🗑️', 'Linha excluída!');
        }

        function excluirSelecionados() {
            const selecionados = linhas.filter(l => l.selecionado);
            if (selecionados.length === 0) {
                showToast('⚠️', 'Nenhuma linha selecionada!');
                return;
            }
            if (!confirm(`Excluir ${selecionados.length} linha(s) selecionada(s)?`)) return;
            linhas = linhas.filter(l => !l.selecionado);
            salvarDados();
            renderizarDetalhes();
            showToast('🗑️', `${selecionados.length} linha(s) excluída(s)!`);
        }

        function limparTabela() {
            if (linhas.length === 0) {
                showToast('⚠️', 'Tabela já está vazia!');
                return;
            }
            if (!confirm('Limpar TODAS as linhas? Esta ação não pode ser desfeita!')) return;
            linhas = [];
            salvarDados();
            renderizarDetalhes();
            showToast('🧹', 'Tabela limpa!');
        }

        // ============================================================
        // GERAR TEXTO DO ORÇAMENTO - APENAS SELECIONADOS
        // ============================================================

        function gerarTextoExportacao() {
            if (!dados || !linhas || linhas.length === 0) {
                showToast('⚠️', 'Nenhum dado para exportar!');
                return;
            }

            const selecionados = linhas.filter(l => l.selecionado);
            const naoSelecionados = linhas.filter(l => !l.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione pelo menos um item para exportar!');
                return;
            }

            if (naoSelecionados.length > 0) {
                const msg = `⚠️ Ainda existem ${naoSelecionados.length} item(ns) que não foram selecionados.\n\nDeseja prosseguir apenas com os ${selecionados.length} item(ns) selecionados?`;
                if (!confirm(msg)) {
                    return;
                }
            }

            const texto = gerarOrcamentoTexto(selecionados);
            mostrarOrcamento(texto);
            showToast('📝', `Orçamento gerado com ${selecionados.length} item(ns)!`);
        }

        function gerarOrcamentoTexto(selecionados) {
            const totalSelecionado = selecionados.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) ||
                1), 0);
            const orcamento = dados.orcamentoMaximo || 0;
            const sobrou = orcamento - totalSelecionado;
            const passou = totalSelecionado - orcamento;

            let dataStr = dados.data ? new Date(dados.data).toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR');

            let texto = '';
            texto += 'ORCAMENTO PARA PC - ITENS SELECIONADOS\n';
            texto += '='.repeat(50) + '\n\n';
            texto += `Gerado em: ${dataStr}\n\n`;
            texto += `ORCAMENTO MAXIMO: R$ ${orcamento.toFixed(2)}\n`;
            texto += `TOTAL SELECIONADO: R$ ${totalSelecionado.toFixed(2)}\n`;
            if (sobrou >= 0) {
                texto += `SOBROU: R$ ${sobrou.toFixed(2)}\n`;
            } else {
                texto += `PASSOU: R$ ${passou.toFixed(2)}\n`;
            }
            texto += `TOTAL DE ITENS: ${selecionados.length}\n`;
            texto += '\n';

            if (selecionados.length > 0) {
                texto += 'COMPONENTES:\n';
                selecionados.forEach((l, index) => {
                    const num = index + 1;
                    const valor = parseFloat(l.valor) || 0;
                    const qtd = parseInt(l.quantidade) || 1;
                    const subtotal = valor * qtd;

                    texto += `   [${num}] ${l.categoria || 'Sem categoria'} - ${l.modelo || 'Sem modelo'}\n`;
                    texto += `      Marca: ${l.marca || '—'}\n`;
                    texto += `      Compatibilidade: ${l.compatibilidade || '—'}\n`;
                    texto += `      Garantia: ${l.garantia || '—'}\n`;
                    texto += `      Loja: ${l.loja || '—'}\n`;
                    if (l.link && l.link.trim() !== '') {
                        texto += `      Link: ${l.link}\n`;
                    } else {
                        texto += `      Link: —\n`;
                    }
                    texto += `      RGB: ${l.rgb || '—'}\n`;
                    texto += `      Cor: ${l.cor || '—'}\n`;
                    texto += `      Quantidade: ${qtd}\n`;
                    texto += `      Valor unitario: R$ ${valor.toFixed(2)}\n`;
                    texto += `      Subtotal: R$ ${subtotal.toFixed(2)}\n`;
                    texto += `      Prioridade: ${l.prioridade || '—'}\n`;
                    texto += `      Status: ${l.status || '—'}\n`;
                    texto += `      Data Compra: ${l.dataCompra || '—'}\n`;
                    texto += `      Compativel: ${l.compativel || '—'}\n`;
                    texto += `      Observacoes: ${l.observacoes || '—'}\n\n`;
                    texto += '\n';
                });
            }

            texto += '-'.repeat(50) + '\n';
            texto += 'Orcamento PC v1.0 - Todos os dados sao locais\n';
            texto += 'Feito por Pablo Gonçalves Santos\n';

            return texto;
        }

        function mostrarOrcamento(texto) {
            const container = document.getElementById('conteudoDetalhes');

            let textoFormatado = texto.replace(/(Link: )(https?:\/\/[^\s]+)/g, '$1<span class="link-destaque">$2</span>');
            textoFormatado = textoFormatado.replace(/(\[(\d+)\])/g, '<span class="num-destaque">$1</span>');
            textoFormatado = textoFormatado.replace(/(Feito por Pablo Gonçalves Santos)/g,
                '<span class="credito-destaque">$1</span>');
            textoFormatado = textoFormatado.replace(/\n/g, '<br>');
            textoFormatado = textoFormatado.replace(/ /g, '&nbsp;');

            let html = `
                        <div style="margin-top: 16px;">
                            <div style="display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap;">
                                <button class="btn btn-success" onclick="copiarOrcamento()">📋 Copiar Orçamento</button>
                                <button class="btn btn-primary" onclick="baixarOrcamento()">💾 Baixar TXT</button>
                                <button class="btn btn-outline" onclick="fecharOrcamento()">✕ Fechar</button>
                            </div>
                            <div class="export-text" id="exportTextArea">
                                ${textoFormatado}
                            </div>
                        </div>
                        `;

            window._textoOrcamento = texto;

            const resumoDiv = container.querySelector('div[style*="border-top"]');
            if (resumoDiv) {
                resumoDiv.style.display = 'none';
            }

            const tableWrapper = container.querySelector('.table-wrapper');
            if (tableWrapper) {
                tableWrapper.style.display = 'none';
            }

            const existingText = container.querySelector('.export-text');
            if (existingText) {
                existingText.parentElement.innerHTML = html;
            } else {
                container.innerHTML += html;
            }
        }

        function copiarOrcamento() {
            const texto = window._textoOrcamento;
            if (!texto) {
                showToast('⚠️', 'Nenhum orçamento para copiar!');
                return;
            }
            navigator.clipboard.writeText(texto).then(() => {
                showToast('📋', 'Orçamento copiado para a área de transferência!');
            }).catch(() => {
                const textarea = document.createElement('textarea');
                textarea.value = texto;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                showToast('📋', 'Orçamento copiado para a área de transferência!');
            });
        }

        function baixarOrcamento() {
            const texto = window._textoOrcamento;
            if (!texto) {
                showToast('⚠️', 'Nenhum orçamento para baixar!');
                return;
            }
            const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `orcamento_pc_itens_selecionados.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('💾', 'Arquivo baixado com sucesso!');
        }

        function fecharOrcamento() {
            renderizarDetalhes();
        }

        // ============================================================
        // EXPORTAÇÃO PDF - APENAS SELECIONADOS
        // ============================================================

        function exportarPDF() {
            if (!dados || !linhas || linhas.length === 0) {
                showToast('⚠️', 'Nenhum dado para exportar!');
                return;
            }

            const selecionados = linhas.filter(l => l.selecionado);
            const naoSelecionados = linhas.filter(l => !l.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione pelo menos um item para exportar!');
                return;
            }

            if (naoSelecionados.length > 0) {
                const msg = `⚠️ Ainda existem ${naoSelecionados.length} item(ns) que não foram selecionados.\n\nDeseja prosseguir apenas com os ${selecionados.length} item(ns) selecionados?`;
                if (!confirm(msg)) {
                    return;
                }
            }

            showToast('⏳', `Gerando PDF com ${selecionados.length} itens...`);

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = function() {
                gerarPDFOrcamento(selecionados);
            };
            script.onerror = function() {
                showToast('❌', 'Erro ao carregar biblioteca PDF. Verifique sua conexão.');
            };
            document.head.appendChild(script);
        }

        function gerarPDFOrcamento(selecionados) {
            try {
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF('p', 'pt', 'a4');
                const pageWidth = doc.internal.pageSize.getWidth();
                const margin = 50;
                const maxWidth = pageWidth - margin - 20;
                let y = 50;

                function escreverTexto(texto, x, y, maxW) {
                    const lines = doc.splitTextToSize(texto, maxW);
                    let currentY = y;
                    lines.forEach((line, i) => {
                        if (i === 0) {
                            doc.text(line, x, currentY);
                        } else {
                            currentY += 12;
                            doc.text(line, x + 20, currentY);
                        }
                    });
                    return currentY + 12;
                }

                function verificarPagina(espacoNecessario) {
                    if (y + espacoNecessario > doc.internal.pageSize.getHeight() - 40) {
                        doc.addPage();
                        y = 40;
                        return true;
                    }
                    return false;
                }

                const totalSelecionado = selecionados.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l
                    .quantidade) || 1), 0);
                const orcamento = dados.orcamentoMaximo || 0;
                const sobrou = orcamento - totalSelecionado;
                const passou = totalSelecionado - orcamento;
                const dataStr = dados.data ? new Date(dados.data).toLocaleString('pt-BR') : new Date().toLocaleString(
                    'pt-BR');

                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.text('ORCAMENTO PARA PC - ITENS SELECIONADOS', pageWidth / 2, y, { align: 'center' });
                y += 16;

                doc.setFontSize(10);
                doc.setFont('helvetica', 'normal');
                doc.line(margin, y, pageWidth - margin, y);
                y += 16;

                doc.text(`Gerado em: ${dataStr}`, margin, y);
                y += 14;

                doc.setFont('helvetica', 'bold');
                doc.text(`ORCAMENTO MAXIMO: R$ ${orcamento.toFixed(2)}`, margin, y);
                y += 14;
                doc.text(`TOTAL SELECIONADO: R$ ${totalSelecionado.toFixed(2)}`, margin, y);
                y += 14;
                doc.setFont('helvetica', 'normal');

                if (sobrou >= 0) {
                    doc.setTextColor(0, 128, 0);
                    doc.text(`SOBROU: R$ ${sobrou.toFixed(2)}`, margin, y);
                } else {
                    doc.setTextColor(220, 38, 38);
                    doc.text(`PASSOU: R$ ${passou.toFixed(2)}`, margin, y);
                }
                doc.setTextColor(0, 0, 0);
                y += 14;
                doc.text(`TOTAL DE ITENS: ${selecionados.length}`, margin, y);

                y += 32;
                verificarPagina(30);

                if (selecionados.length > 0) {
                    doc.setFont('helvetica', 'bold');
                    doc.text('COMPONENTES:', margin, y);
                    y += 14;
                    doc.setFont('helvetica', 'normal');

                    selecionados.forEach((l, index) => {
                        const num = index + 1;
                        const valor = parseFloat(l.valor) || 0;
                        const qtd = parseInt(l.quantidade) || 1;
                        const subtotal = valor * qtd;

                        verificarPagina(60);

                        doc.setFont('helvetica', 'bold');
                        const tituloItem =
                            `   [${num}] ${l.categoria || 'Sem categoria'} - ${l.modelo || 'Sem modelo'}`;
                        verificarPagina(20);
                        y = escreverTexto(tituloItem, margin, y, maxWidth);
                        doc.setFont('helvetica', 'normal');

                        const campos = [
                            `      Marca: ${l.marca || '—'}`,
                            `      Compatibilidade: ${l.compatibilidade || '—'}`,
                            `      Garantia: ${l.garantia || '—'}`,
                            `      Loja: ${l.loja || '—'}`
                        ];

                        campos.forEach(campo => {
                            verificarPagina(20);
                            y = escreverTexto(campo, margin, y, maxWidth);
                        });

                        if (l.link && l.link.trim() !== '') {
                            verificarPagina(30);
                            doc.setTextColor(0, 0, 0);
                            doc.setFont('helvetica', 'normal');
                            doc.text(`      Link:`, margin, y);
                            const linkX = margin + doc.getTextWidth(`      Link: `);
                            doc.setTextColor(0, 100, 255);
                            doc.setFont('helvetica', 'bold');

                            const linkLines = doc.splitTextToSize(l.link, maxWidth - doc.getTextWidth(`      Link: `));
                            linkLines.forEach((line, i) => {
                                if (i === 0) {
                                    verificarPagina(20);
                                    doc.text(line, linkX, y);
                                } else {
                                    y += 12;
                                    verificarPagina(20);
                                    doc.text(line, margin + 30, y);
                                }
                            });
                            y += 12;
                            doc.setTextColor(0, 0, 0);
                            doc.setFont('helvetica', 'normal');
                        } else {
                            const linkTexto = `      Link: —`;
                            verificarPagina(20);
                            y = escreverTexto(linkTexto, margin, y, maxWidth);
                        }

                        const maisCampos = [
                            `      RGB: ${l.rgb || '—'}`,
                            `      Cor: ${l.cor || '—'}`,
                            `      Quantidade: ${qtd}`,
                            `      Valor unitario: R$ ${valor.toFixed(2)}`,
                            `      Subtotal: R$ ${subtotal.toFixed(2)}`,
                            `      Prioridade: ${l.prioridade || '—'}`,
                            `      Status: ${l.status || '—'}`,
                            `      Data Compra: ${l.dataCompra || '—'}`,
                            `      Compativel: ${l.compativel || '—'}`,
                            `      Observacoes: ${l.observacoes || '—'}`
                        ];

                        maisCampos.forEach(campo => {
                            verificarPagina(20);
                            y = escreverTexto(campo, margin, y, maxWidth);
                        });

                        y += 24;
                        verificarPagina(30);
                    });
                }

                y += 8;
                verificarPagina(20);
                doc.line(margin, y, pageWidth - margin, y);
                y += 12;
                doc.setFontSize(9);
                doc.setFont('helvetica', 'italic');
                doc.text('Orcamento PC v1.0 - Todos os dados sao locais', pageWidth / 2, y, { align: 'center' });
                y += 14;
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(0, 100, 255);
                doc.text('Feito por Pablo Gonçalves Santos', pageWidth / 2, y, { align: 'center' });
                doc.setTextColor(0, 0, 0);

                doc.save('orcamento_pc_itens_selecionados.pdf');
                showToast('✅', `PDF exportado com ${selecionados.length} itens!`);

            } catch (e) {
                console.error('Erro no PDF:', e);
                showToast('❌', 'Erro ao gerar PDF: ' + e.message);
            }
        }

        function voltarIndex() {
            window.location.href = 'index.html';
        }

        // ============================================================
        // TOAST
        // ============================================================

        const toast = document.getElementById('toast');
        const toastIcon = document.getElementById('toastIcon');
        const toastMsg = document.getElementById('toastMsg');
        let toastTimer;

        function showToast(icon, msg) {
            toastIcon.textContent = icon;
            toastMsg.textContent = msg;
            toast.classList.add('show');
            clearTimeout(toastTimer);
            toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
        }

        // ============================================================
        // TEMA
        // ============================================================

        const themeToggle = document.getElementById('themeToggle');
        const themeIcon = document.getElementById('themeIcon');
        const themeLabel = document.getElementById('themeLabel');

        function getTheme() {
            return document.documentElement.getAttribute('data-theme') || 'light';
        }

        function setTheme(theme) {
            document.documentElement.setAttribute('data-theme', theme);
            localStorage.setItem('theme', theme);
            themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
            themeLabel.textContent = theme === 'dark' ? 'Claro' : 'Escuro';
        }

        themeToggle.addEventListener('click', () => {
            const current = getTheme();
            setTheme(current === 'dark' ? 'light' : 'dark');
        });

        const savedTheme = localStorage.getItem('theme');
        if (savedTheme) setTheme(savedTheme);
        else if (window.matchMedia('(prefers-color-scheme: dark)').matches) setTheme('dark');

        // ============================================================
        // NAV - DROPDOWN COM Z-INDEX CORRETO
        // ============================================================

        const navBtn = document.getElementById('navDropdownBtn');
        const navMenu = document.getElementById('navMenu');
        const navArrow = document.getElementById('navArrow');

        navBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            navMenu.classList.toggle('open');
            navArrow.classList.toggle('open');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.nav-dropdown')) {
                navMenu.classList.remove('open');
                navArrow.classList.remove('open');
            }
        });

        document.querySelectorAll('.nav-menu a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('open');
                navArrow.classList.remove('open');
            });
        });

        // ============================================================
        // INICIALIZAÇÃO
        // ============================================================

        if (carregarDados()) {
            renderizarDetalhes();
            console.log('📄 detalhes.html carregado com dados');
        } else {
            document.getElementById('conteudoDetalhes').innerHTML = `
                        <div class="empty-state">
                            <span class="icon">📭</span>
                            <h3>Nenhum orçamento encontrado</h3>
                            <p>Volte ao início e crie um orçamento primeiro.</p>
                            <br />
                            <button class="btn btn-primary" onclick="voltarIndex()">🏠 Ir para o Início</button>
                        </div>
                    `;
            document.getElementById('dataOrcamento').textContent = 'Sem dados';
            document.getElementById('selecionadosCount').textContent = '0 selecionados';
            console.log('📄 detalhes.html - sem dados');
        }
