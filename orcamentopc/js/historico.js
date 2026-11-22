        // ============================================================
        // CARREGAR DADOS
        // ============================================================

        let historico = [];
        let contadorId = 0;
        let todosMarcados = false;

        function carregarHistorico() {
            const raw = localStorage.getItem('orcamento_pc_historico');
            if (!raw) {
                return false;
            }
            try {
                const parsed = JSON.parse(raw);
                historico = parsed.map((item, index) => {
                    if (!item.id) {
                        item.id = contadorId++;
                    } else {
                        contadorId = Math.max(contadorId, item.id + 1);
                    }
                    if (item.selecionado === undefined) {
                        item.selecionado = false;
                    }
                    if (item.linhas) {
                        item.linhas = item.linhas.map((l, idx) => {
                            if (!l.id) l.id = idx + 1;
                            return l;
                        });
                    }
                    return item;
                });
                historico.sort((a, b) => {
                    const dateA = new Date(a.data || a.timestamp || 0);
                    const dateB = new Date(b.data || b.timestamp || 0);
                    return dateB - dateA;
                });
                return true;
            } catch (e) {
                console.error('Erro ao carregar histórico:', e);
                return false;
            }
        }

        function salvarHistorico() {
            localStorage.setItem('orcamento_pc_historico', JSON.stringify(historico));
        }

        // ============================================================
        // RECUPERAR ORÇAMENTO SELECIONADO
        // ============================================================

        function recuperarSelecionado() {
            const selecionados = historico.filter(h => h.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione um orçamento para recuperar!');
                return;
            }

            if (selecionados.length > 1) {
                showToast('⚠️', 'Selecione apenas um orçamento por vez!');
                return;
            }

            const item = selecionados[0];

            if (!item.linhas || item.linhas.length === 0) {
                showToast('⚠️', 'Este orçamento não possui componentes para recuperar!');
                return;
            }

            const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp || Date.now())
                .toLocaleString('pt-BR');
            if (!confirm(
                    `Deseja recuperar o orçamento de ${dataStr} com ${item.linhas.length} componentes?\n\nIsso substituirá os dados atuais no início.`
                )) {
                return;
            }

            const dadosParaRecuperar = {
                linhas: item.linhas.map(l => ({
                    ...l,
                    selecionado: false
                })),
                orcamentoMaximo: item.orcamentoMaximo || 0,
                total: item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) ||
                    1), 0),
                data: new Date().toISOString()
            };

            localStorage.setItem('orcamento_pc_atual', JSON.stringify(dadosParaRecuperar));
            localStorage.setItem('orcamento_pc_linhas', JSON.stringify(dadosParaRecuperar.linhas));

            showToast('✅', 'Orçamento recuperado com sucesso! Redirecionando para o Início...');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 800);
        }

        // ============================================================
        // RENDER
        // ============================================================

        function renderizarHistorico() {
            const container = document.getElementById('conteudoHistorico');

            if (!historico || historico.length === 0) {
                container.innerHTML = `
                            <div class="empty-state">
                                <span class="icon">📭</span>
                                <h3>Nenhum orçamento salvo</h3>
                                <p>Volte ao início e crie seu primeiro orçamento.</p>
                                <br />
                                <button class="btn btn-primary" onclick="voltarIndex()">🏠 Ir para o Início</button>
                            </div>
                        `;
                document.getElementById('totalHistorico').textContent = '0 orçamentos';
                atualizarSelecionadosCount();
                atualizarBotaoToggle();
                return;
            }

            document.getElementById('totalHistorico').textContent = `${historico.length} orçamento${historico.length > 1 ? 's' : ''}`;

            let html = `
                        <div class="table-wrapper">
                            <table>
                                <thead>
                                    <tr>
                                        <th style="width:30px; min-width:30px;">#</th>
                                        <th style="width:30px; min-width:30px;">
                                            <input type="checkbox" id="selectAll" onchange="toggleAllCheckboxes()" />
                                        </th>
                                        <th style="min-width:120px;">Data</th>
                                        <th style="min-width:90px;">Componentes</th>
                                        <th style="min-width:100px;">Total</th>
                                        <th style="min-width:120px;">Orçamento Máx</th>
                                        <th style="min-width:90px;">Situação</th>
                                        <th style="width:200px; min-width:200px;">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                        `;

            historico.forEach((item, index) => {
                const num = index + 1;
                const checked = item.selecionado ? 'checked' : '';
                const total = item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l
                    .quantidade) || 1), 0);
                const orcamento = item.orcamentoMaximo || 0;
                const sobrou = orcamento - total;
                const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp ||
                    Date.now()).toLocaleString('pt-BR');
                const qtdItens = item.linhas ? item.linhas.length : 0;
                const situacao = sobrou >= 0 ? '✅ Dentro' : '❌ Excedeu';

                html += `
                            <tr class="${item.selecionado ? 'selecionado' : ''}">
                                <td style="text-align:center; font-weight:600; color:var(--text-muted);">${num}</td>
                                <td class="checkbox-cell">
                                    <input type="checkbox" class="linha-checkbox" data-id="${item.id}" ${checked} onchange="toggleLinha(${item.id})" />
                                </td>
                                <td>${dataStr}</td>
                                <td>${qtdItens} itens</td>
                                <td>R$ ${total.toFixed(2)}</td>
                                <td>R$ ${orcamento.toFixed(2)}</td>
                                <td>${situacao}</td>
                                <td>
                                    <div class="row-actions">
                                        <button class="btn btn-primary btn-sm" onclick="visualizarOrcamento(${item.id})">👁️ Ver</button>
                                        <button class="btn btn-recuperar btn-sm" onclick="recuperarOrcamento(${item.id})">🔄 Recuperar</button>
                                        <button class="btn btn-danger btn-sm" onclick="excluirOrcamento(${item.id})">✕</button>
                                    </div>
                                </td>
                            </tr>
                        `;
            });

            html += `
                                </tbody>
                            </table>
                        </div>
                        `;

            container.innerHTML = html;
            atualizarSelectAll();
            atualizarSelecionadosCount();
            atualizarBotaoToggle();
        }

        // ============================================================
        // FUNÇÕES DE MANIPULAÇÃO
        // ============================================================

        function toggleLinha(id) {
            const item = historico.find(h => h.id === id);
            if (item) {
                item.selecionado = !item.selecionado;
                salvarHistorico();
                renderizarHistorico();
            }
        }

        function toggleAllCheckboxes() {
            const checked = document.getElementById('selectAll').checked;
            historico.forEach(h => h.selecionado = checked);
            salvarHistorico();
            renderizarHistorico();
        }

        function atualizarSelectAll() {
            const allChecked = historico.length > 0 && historico.every(h => h.selecionado);
            const el = document.getElementById('selectAll');
            if (el) el.checked = allChecked;
            todosMarcados = allChecked;
        }

        function atualizarSelecionadosCount() {
            const count = historico.filter(h => h.selecionado).length;
            const el = document.getElementById('selecionadosCount');
            if (el) el.textContent = `${count} selecionados`;
        }

        function atualizarBotaoToggle() {
            const btn = document.getElementById('btnToggleTodos');
            const texto = document.getElementById('toggleTexto');
            const allSelected = historico.length > 0 && historico.every(h => h.selecionado);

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
            if (historico.length === 0) {
                showToast('⚠️', 'Nenhum orçamento para marcar!');
                return;
            }

            const allSelected = historico.every(h => h.selecionado);
            historico.forEach(h => h.selecionado = !allSelected);
            salvarHistorico();
            renderizarHistorico();

            if (allSelected) {
                showToast('⬜', 'Todos desmarcados!');
            } else {
                showToast('☑️', 'Todos marcados!');
            }
        }

        function excluirOrcamento(id) {
            if (!confirm('Excluir este orçamento do histórico?')) return;
            historico = historico.filter(h => h.id !== id);
            salvarHistorico();
            renderizarHistorico();
            showToast('🗑️', 'Orçamento excluído!');
        }

        function excluirSelecionados() {
            const selecionados = historico.filter(h => h.selecionado);
            if (selecionados.length === 0) {
                showToast('⚠️', 'Nenhum orçamento selecionado!');
                return;
            }
            if (!confirm(`Excluir ${selecionados.length} orçamento(s) selecionado(s)?`)) return;
            const ids = selecionados.map(h => h.id);
            historico = historico.filter(h => !ids.includes(h.id));
            salvarHistorico();
            renderizarHistorico();
            showToast('🗑️', `${selecionados.length} orçamento(s) excluído(s)!`);
        }

        function limparHistorico() {
            if (historico.length === 0) {
                showToast('⚠️', 'Histórico já está vazio!');
                return;
            }
            if (!confirm('Limpar TODO o histórico? Esta ação não pode ser desfeita!')) return;
            historico = [];
            salvarHistorico();
            renderizarHistorico();
            showToast('🧹', 'Histórico limpo!');
        }

        function voltarIndex() {
            window.location.href = 'index.html';
        }

        function recuperarOrcamento(id) {
            const item = historico.find(h => h.id === id);
            if (!item) {
                showToast('⚠️', 'Orçamento não encontrado!');
                return;
            }

            if (!item.linhas || item.linhas.length === 0) {
                showToast('⚠️', 'Este orçamento não possui componentes para recuperar!');
                return;
            }

            const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp || Date.now())
                .toLocaleString('pt-BR');
            if (!confirm(
                    `Deseja recuperar o orçamento de ${dataStr} com ${item.linhas.length} componentes?\n\nIsso substituirá os dados atuais no início.`
                )) {
                return;
            }

            const dadosParaRecuperar = {
                linhas: item.linhas.map(l => ({
                    ...l,
                    selecionado: false
                })),
                orcamentoMaximo: item.orcamentoMaximo || 0,
                total: item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) ||
                    1), 0),
                data: new Date().toISOString()
            };

            localStorage.setItem('orcamento_pc_atual', JSON.stringify(dadosParaRecuperar));
            localStorage.setItem('orcamento_pc_linhas', JSON.stringify(dadosParaRecuperar.linhas));

            showToast('✅', 'Orçamento recuperado! Redirecionando para o Início...');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 800);
        }

        // ============================================================
        // VISUALIZAR ORÇAMENTO (MODAL)
        // ============================================================

        function visualizarOrcamento(id) {
            const item = historico.find(h => h.id === id);
            if (!item) {
                showToast('⚠️', 'Orçamento não encontrado!');
                return;
            }

            const modal = document.getElementById('modalVisualizar');
            const titulo = document.getElementById('modalTitulo');
            const body = document.getElementById('modalBody');

            const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp || Date.now())
                .toLocaleString('pt-BR');
            titulo.textContent = `📄 Orçamento - ${dataStr}`;

            const total = item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) ||
                1), 0);
            const orcamento = item.orcamentoMaximo || 0;
            const sobrou = orcamento - total;
            const passou = total - orcamento;

            let html = `
                        <div style="margin-bottom: 16px; padding: 14px 18px; background: var(--bg-input); border-radius: 12px; border: 1px solid var(--border-color);">
                            <p><strong>Data:</strong> ${dataStr}</p>
                            <p><strong>Orçamento Máximo:</strong> R$ ${orcamento.toFixed(2)}</p>
                            <p><strong>Total:</strong> R$ ${total.toFixed(2)}</p>
                            <p style="color: ${sobrou >= 0 ? 'var(--success)' : 'var(--danger)'};">
                                <strong>${sobrou >= 0 ? '✅ Sobrou' : '❌ Passou'}:</strong> 
                                R$ ${sobrou >= 0 ? sobrou.toFixed(2) : passou.toFixed(2)}
                            </p>
                            <p><strong>Total de itens:</strong> ${item.linhas ? item.linhas.length : 0}</p>
                        </div>
                        <hr style="border-color: var(--border-color); margin: 12px 0;" />
                        <h3 style="margin-bottom: 12px;">📦 Componentes</h3>
                        `;

            if (item.linhas && item.linhas.length > 0) {
                item.linhas.forEach((l, index) => {
                    const num = index + 1;
                    const valor = parseFloat(l.valor) || 0;
                    const qtd = parseInt(l.quantidade) || 1;
                    const subtotal = valor * qtd;

                    let linkHtml = l.link && l.link.trim() !== '' ?
                        `<span class="valor-link">${l.link}</span>` : '—';

                    html += `
                                <div class="item">
                                    <div class="titulo-item"><span class="num-destaque">[${num}]</span> ${l.categoria || 'Sem categoria'} - ${l.modelo || 'Sem modelo'}</div>
                                    <div class="detalhe"><span class="label">Marca</span><span class="valor">${l.marca || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Compatibilidade</span><span class="valor">${l.compatibilidade || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Garantia</span><span class="valor">${l.garantia || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Loja</span><span class="valor">${l.loja || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Link</span><span class="valor">${linkHtml}</span></div>
                                    <div class="detalhe"><span class="label">RGB</span><span class="valor">${l.rgb || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Cor</span><span class="valor">${l.cor || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Quantidade</span><span class="valor">${qtd}</span></div>
                                    <div class="detalhe"><span class="label">Valor unitário</span><span class="valor">R$ ${valor.toFixed(2)}</span></div>
                                    <div class="detalhe"><span class="label">Subtotal</span><span class="valor">R$ ${subtotal.toFixed(2)}</span></div>
                                    <div class="detalhe"><span class="label">Prioridade</span><span class="valor">${l.prioridade || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Status</span><span class="valor">${l.status || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Data Compra</span><span class="valor">${l.dataCompra || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Compatível</span><span class="valor">${l.compativel || '—'}</span></div>
                                    <div class="detalhe"><span class="label">Observações</span><span class="valor">${l.observacoes || '—'}</span></div>
                                </div>
                            `;
                });

                html += `
                            <div class="total-modal">
                                <span>Total Geral</span>
                                <span>R$ ${total.toFixed(2)}</span>
                            </div>
                        `;
            } else {
                html += `<p style="color: var(--text-muted);">Nenhum componente encontrado.</p>`;
            }

            body.innerHTML = html;
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function fecharModal() {
            document.getElementById('modalVisualizar').classList.remove('active');
            document.body.style.overflow = '';
        }

        document.getElementById('modalVisualizar').addEventListener('click', function(e) {
            if (e.target === this) {
                fecharModal();
            }
        });

        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                fecharModal();
            }
        });

        // ============================================================
        // GERAR TEXTO PARA EXPORTAÇÃO - APENAS SELECIONADOS
        // ============================================================

        function gerarTextoExportacao() {
            const selecionados = historico.filter(h => h.selecionado);
            const naoSelecionados = historico.filter(h => !h.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione pelo menos um orçamento para exportar!');
                return;
            }

            if (naoSelecionados.length > 0) {
                const msg = `⚠️ Ainda existem ${naoSelecionados.length} orçamento(s) que não foram selecionados.\n\nDeseja prosseguir apenas com o(s) ${selecionados.length} orçamento(s) selecionado(s)?`;
                if (!confirm(msg)) {
                    return;
                }
            }

            let texto = '';
            texto += 'HISTORICO DE ORCAMENTOS - ITENS SELECIONADOS\n';
            texto += '='.repeat(60) + '\n\n';

            selecionados.forEach((item, index) => {
                const num = index + 1;
                const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp ||
                    Date.now()).toLocaleString('pt-BR');
                const total = item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l
                    .quantidade) || 1), 0);
                const orcamento = item.orcamentoMaximo || 0;
                const sobrou = orcamento - total;
                const passou = total - orcamento;

                texto += `[${num}] ORCAMENTO - ${dataStr}\n`;
                texto += `   Orcamento Maximo: R$ ${orcamento.toFixed(2)}\n`;
                texto += `   Total: R$ ${total.toFixed(2)}\n`;
                texto += `   ${sobrou >= 0 ? 'Sobrou' : 'Passou'}: R$ ${sobrou >= 0 ? sobrou.toFixed(2) : passou.toFixed(2)}\n`;
                texto += `   Total de itens: ${item.linhas ? item.linhas.length : 0}\n`;
                texto += '\n';

                if (item.linhas && item.linhas.length > 0) {
                    texto += '   COMPONENTES:\n';
                    item.linhas.forEach((l, idx) => {
                        const numItem = idx + 1;
                        const valor = parseFloat(l.valor) || 0;
                        const qtd = parseInt(l.quantidade) || 1;
                        const subtotal = valor * qtd;

                        texto +=
                            `      [${numItem}] ${l.categoria || 'Sem categoria'} - ${l.modelo || 'Sem modelo'}\n`;
                        texto += `         Marca: ${l.marca || '—'}\n`;
                        texto += `         Compatibilidade: ${l.compatibilidade || '—'}\n`;
                        texto += `         Garantia: ${l.garantia || '—'}\n`;
                        texto += `         Loja: ${l.loja || '—'}\n`;
                        if (l.link && l.link.trim() !== '') {
                            texto += `         Link: ${l.link}\n`;
                        } else {
                            texto += `         Link: —\n`;
                        }
                        texto += `         RGB: ${l.rgb || '—'}\n`;
                        texto += `         Cor: ${l.cor || '—'}\n`;
                        texto += `         Quantidade: ${qtd}\n`;
                        texto += `         Valor unitario: R$ ${valor.toFixed(2)}\n`;
                        texto += `         Subtotal: R$ ${subtotal.toFixed(2)}\n`;
                        texto += `         Prioridade: ${l.prioridade || '—'}\n`;
                        texto += `         Status: ${l.status || '—'}\n`;
                        texto += `         Data Compra: ${l.dataCompra || '—'}\n`;
                        texto += `         Compativel: ${l.compativel || '—'}\n`;
                        texto += `         Observacoes: ${l.observacoes || '—'}\n\n`;
                        texto += '\n';
                    });
                }

                texto += '-'.repeat(60) + '\n\n';
            });

            texto += 'Orcamento PC v1.0 - Todos os dados sao locais\n';
            texto += 'Feito por Pablo Gonçalves Santos\n';

            mostrarTextoExportacao(texto);
            showToast('📝', `Texto gerado com ${selecionados.length} orçamento(s)!`);
        }

        function mostrarTextoExportacao(texto) {
            const container = document.getElementById('conteudoHistorico');

            let textoFormatado = texto.replace(/(Link: )(https?:\/\/[^\s]+)/g, '$1<span class="link-destaque">$2</span>');
            textoFormatado = textoFormatado.replace(/(\[(\d+)\])/g, '<span class="num-destaque">$1</span>');
            textoFormatado = textoFormatado.replace(/(Feito por Pablo Gonçalves Santos)/g,
                '<span class="credito-destaque">$1</span>');
            textoFormatado = textoFormatado.replace(/\n/g, '<br>');
            textoFormatado = textoFormatado.replace(/ /g, '&nbsp;');

            let html = `
                        <div style="margin-top: 16px;">
                            <div style="display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap;">
                                <button class="btn btn-success" onclick="copiarTexto()">📋 Copiar Texto</button>
                                <button class="btn btn-primary" onclick="baixarTexto()">💾 Baixar TXT</button>
                                <button class="btn btn-outline" onclick="fecharTexto()">✕ Fechar</button>
                            </div>
                            <div class="export-text" id="exportTextArea">
                                ${textoFormatado}
                            </div>
                        </div>
                        `;

            window._textoExportacao = texto;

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

        function copiarTexto() {
            const texto = window._textoExportacao;
            if (!texto) {
                showToast('⚠️', 'Nenhum texto para copiar!');
                return;
            }
            navigator.clipboard.writeText(texto).then(() => {
                showToast('📋', 'Texto copiado para a área de transferência!');
            }).catch(() => {
                const textarea = document.createElement('textarea');
                textarea.value = texto;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                showToast('📋', 'Texto copiado para a área de transferência!');
            });
        }

        function baixarTexto() {
            const texto = window._textoExportacao;
            if (!texto) {
                showToast('⚠️', 'Nenhum texto para baixar!');
                return;
            }
            const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `historico_orcamentos.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('💾', 'Arquivo baixado com sucesso!');
        }

        function fecharTexto() {
            renderizarHistorico();
        }

        // ============================================================
        // EXPORTAÇÃO PDF - APENAS SELECIONADOS
        // ============================================================

        function exportarPDF() {
            const selecionados = historico.filter(h => h.selecionado);
            const naoSelecionados = historico.filter(h => !h.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione pelo menos um orçamento para exportar!');
                return;
            }

            if (naoSelecionados.length > 0) {
                const msg = `⚠️ Ainda existem ${naoSelecionados.length} orçamento(s) que não foram selecionados.\n\nDeseja prosseguir apenas com o(s) ${selecionados.length} orçamento(s) selecionado(s)?`;
                if (!confirm(msg)) {
                    return;
                }
            }

            showToast('⏳', `Gerando PDF com ${selecionados.length} orçamento(s)...`);

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = function() {
                gerarPDFHistorico(selecionados);
            };
            script.onerror = function() {
                showToast('❌', 'Erro ao carregar biblioteca PDF. Verifique sua conexão.');
            };
            document.head.appendChild(script);
        }

        function gerarPDFHistorico(selecionados) {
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

                // ===== TÍTULO PRINCIPAL =====
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.text('HISTORICO DE ORCAMENTOS', pageWidth / 2, y, { align: 'center' });
                y += 16;

                // ===== LINHA SEPARADORA =====
                doc.setFontSize(10);
                doc.setFont('helvetica', 'normal');
                doc.line(margin, y, pageWidth - margin, y);
                y += 16;

                selecionados.forEach((item, index) => {
                    const num = index + 1;
                    const dataStr = item.data ? new Date(item.data).toLocaleString('pt-BR') : new Date(item.timestamp ||
                        Date.now()).toLocaleString('pt-BR');
                    const total = item.total || item.linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (
                        parseInt(l.quantidade) || 1), 0);
                    const orcamento = item.orcamentoMaximo || 0;
                    const sobrou = orcamento - total;
                    const passou = total - orcamento;

                    verificarPagina(80);

                    // ===== TÍTULO DO ORÇAMENTO =====
                    doc.setFont('helvetica', 'bold');
                    doc.text(`[${num}] ORCAMENTO - ${dataStr}`, margin, y);
                    y += 14;
                    doc.setFont('helvetica', 'normal');

                    // ===== DADOS DO ORÇAMENTO =====
                    doc.setFont('helvetica', 'bold');
                    doc.text(`   Orcamento Maximo: R$ ${orcamento.toFixed(2)}`, margin, y);
                    y += 12;
                    doc.text(`   Total: R$ ${total.toFixed(2)}`, margin, y);
                    y += 12;
                    doc.setFont('helvetica', 'normal');

                    // ===== SITUAÇÃO COM CORES =====
                    if (sobrou >= 0) {
                        doc.setTextColor(0, 128, 0);
                        doc.text(`   Sobrou: R$ ${sobrou.toFixed(2)}`, margin, y);
                    } else {
                        doc.setTextColor(220, 38, 38);
                        doc.text(`   Passou: R$ ${passou.toFixed(2)}`, margin, y);
                    }
                    doc.setTextColor(0, 0, 0);
                    doc.setFont('helvetica', 'normal');
                    y += 12;

                    doc.text(`   Total de itens: ${item.linhas ? item.linhas.length : 0}`, margin, y);

                    // ===== DUAS LINHAS EM BRANCO ANTES DE COMPONENTES =====
                    y += 32;
                    verificarPagina(30);

                    if (item.linhas && item.linhas.length > 0) {
                        doc.setFont('helvetica', 'bold');
                        doc.text('   COMPONENTES:', margin, y);
                        y += 14;
                        doc.setFont('helvetica', 'normal');

                        item.linhas.forEach((l, idx) => {
                            const numItem = idx + 1;
                            const valor = parseFloat(l.valor) || 0;
                            const qtd = parseInt(l.quantidade) || 1;
                            const subtotal = valor * qtd;

                            verificarPagina(60);

                            // ===== TÍTULO DO ITEM EM NEGRITO =====
                            doc.setFont('helvetica', 'bold');
                            const tituloItem =
                                `      [${numItem}] ${l.categoria || 'Sem categoria'} - ${l.modelo || 'Sem modelo'}`;
                            verificarPagina(20);
                            y = escreverTexto(tituloItem, margin, y, maxWidth);
                            doc.setFont('helvetica', 'normal');

                            // ===== CAMPOS DO ITEM =====
                            const campos = [
                                `         Marca: ${l.marca || '—'}`,
                                `         Compatibilidade: ${l.compatibilidade || '—'}`,
                                `         Garantia: ${l.garantia || '—'}`,
                                `         Loja: ${l.loja || '—'}`
                            ];

                            campos.forEach(campo => {
                                verificarPagina(20);
                                y = escreverTexto(campo, margin, y, maxWidth);
                            });

                            // ===== LINK EM AZUL =====
                            if (l.link && l.link.trim() !== '') {
                                verificarPagina(30);
                                doc.setTextColor(0, 0, 0);
                                doc.setFont('helvetica', 'normal');
                                doc.text(`         Link:`, margin, y);
                                const linkX = margin + doc.getTextWidth(`         Link: `);
                                doc.setTextColor(0, 100, 255);
                                doc.setFont('helvetica', 'bold');

                                const linkLines = doc.splitTextToSize(l.link, maxWidth - doc.getTextWidth(
                                    `         Link: `));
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
                                const linkTexto = `         Link: —`;
                                verificarPagina(20);
                                y = escreverTexto(linkTexto, margin, y, maxWidth);
                            }

                            // ===== DEMAIS CAMPOS =====
                            const maisCampos = [
                                `         RGB: ${l.rgb || '—'}`,
                                `         Cor: ${l.cor || '—'}`,
                                `         Quantidade: ${qtd}`,
                                `         Valor unitario: R$ ${valor.toFixed(2)}`,
                                `         Subtotal: R$ ${subtotal.toFixed(2)}`,
                                `         Prioridade: ${l.prioridade || '—'}`,
                                `         Status: ${l.status || '—'}`,
                                `         Data Compra: ${l.dataCompra || '—'}`,
                                `         Compativel: ${l.compativel || '—'}`,
                                `         Observacoes: ${l.observacoes || '—'}`
                            ];

                            maisCampos.forEach(campo => {
                                verificarPagina(20);
                                y = escreverTexto(campo, margin, y, maxWidth);
                            });

                            y += 24;
                            verificarPagina(30);
                        });
                    }

                    // ===== LINHA SEPARADORA ENTRE ORÇAMENTOS =====
                    y += 8;
                    verificarPagina(20);
                    doc.line(margin, y, pageWidth - margin, y);
                    y += 16;
                });

                // ===== RODAPÉ =====
                verificarPagina(30);
                doc.setFontSize(9);
                doc.setFont('helvetica', 'italic');
                doc.text('Orcamento PC v1.0 - Todos os dados sao locais', pageWidth / 2, doc.internal.pageSize.getHeight() -
                    20, { align: 'center' });
                y = doc.internal.pageSize.getHeight() - 6;
                doc.setFont('helvetica', 'bold');
                doc.setTextColor(0, 100, 255);
                doc.text('Feito por Pablo Gonçalves Santos', pageWidth / 2, y, { align: 'center' });
                doc.setTextColor(0, 0, 0);

                doc.save('historico_orcamentos.pdf');
                showToast('✅', `PDF exportado com ${selecionados.length} orçamento(s)!`);

            } catch (e) {
                console.error('Erro no PDF:', e);
                showToast('❌', 'Erro ao gerar PDF: ' + e.message);
            }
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

        if (carregarHistorico()) {
            renderizarHistorico();
            console.log('📜 historico.html carregado com', historico.length, 'itens');
        } else {
            document.getElementById('conteudoHistorico').innerHTML = `
                        <div class="empty-state">
                            <span class="icon">📭</span>
                            <h3>Nenhum orçamento salvo</h3>
                            <p>Volte ao início e crie seu primeiro orçamento.</p>
                            <br />
                            <button class="btn btn-primary" onclick="voltarIndex()">🏠 Ir para o Início</button>
                        </div>
                    `;
            document.getElementById('totalHistorico').textContent = '0 orçamentos';
            document.getElementById('selecionadosCount').textContent = '0 selecionados';
            console.log('📜 historico.html - sem dados');
        }
