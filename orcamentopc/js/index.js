        // ============================================================
        // FUNÇÕES DE FORMATAÇÃO DE MOEDA (LEVES E RÁPIDAS)
        // ============================================================

        function parseMoedaBRL(valor) {
            if (!valor) return 0;
            let limpo = valor.toString().replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
            return parseFloat(limpo) || 0;
        }

        function formatarMoedaBRL(valor) {
            if (isNaN(valor) || valor === 0) return 'R$ 0,00';
            let negativo = valor < 0;
            let abs = Math.abs(valor);
            let str = abs.toFixed(2).replace('.', ',');
            let partes = str.split(',');
            let inteiro = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            return (negativo ? '- ' : '') + 'R$ ' + inteiro + ',' + partes[1];
        }

        function formatarMoeda(input) {
            let valor = input.value;
            valor = valor.replace(/[^\d,]/g, '');
            if (valor === '') {
                input.value = '';
                atualizarResumo();
                return;
            }
            if (!valor.includes(',')) {
                valor = valor + ',00';
            }
            let partes = valor.split(',');
            let inteiro = partes[0];
            let decimal = partes[1] || '00';
            decimal = decimal.substring(0, 2);
            if (decimal.length < 2) {
                decimal = decimal.padEnd(2, '0');
            }
            inteiro = inteiro.replace(/^0+/, '');
            if (inteiro === '') inteiro = '0';
            inteiro = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            input.value = 'R$ ' + inteiro + ',' + decimal;
            atualizarResumo();
        }

        function getValorMoeda(input) {
            if (!input || !input.value) return 0;
            let valor = input.value.replace(/[R$\s]/g, '').replace(/\./g, '').replace(',', '.');
            return parseFloat(valor) || 0;
        }

        function formatarValorCampo(input) {
            let valor = input.value;
            valor = valor.replace(/[^\d,]/g, '');
            if (valor === '') {
                input.value = '';
                const id = parseInt(input.dataset.id);
                const linha = linhas.find(l => l.id === id);
                if (linha) {
                    linha.valor = 0;
                    salvarDados();
                    atualizarResumo();
                }
                return;
            }
            if (!valor.includes(',')) {
                valor = valor + ',00';
            }
            let partes = valor.split(',');
            let inteiro = partes[0];
            let decimal = partes[1] || '00';
            decimal = decimal.substring(0, 2);
            if (decimal.length < 2) {
                decimal = decimal.padEnd(2, '0');
            }
            inteiro = inteiro.replace(/^0+/, '');
            if (inteiro === '') inteiro = '0';
            inteiro = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
            const valorFormatado = 'R$ ' + inteiro + ',' + decimal;
            input.value = valorFormatado;
            const id = parseInt(input.dataset.id);
            const linha = linhas.find(l => l.id === id);
            if (linha) {
                let numStr = inteiro.replace(/\./g, '') + '.' + decimal;
                linha.valor = parseFloat(numStr) || 0;
                if (camposInvalidos[id] && camposInvalidos[id]['valor']) {
                    delete camposInvalidos[id]['valor'];
                    if (Object.keys(camposInvalidos[id]).length === 0) {
                        delete camposInvalidos[id];
                    }
                    input.classList.remove('invalido');
                }
                salvarDados();
                atualizarResumo();
            }
        }

        // ============================================================
        // DADOS
        // ============================================================

        const categorias = [
            'Processador', 'Placa de Vídeo', 'Memória RAM', 'SSD', 'Fonte',
            'Gabinete', 'Water Cooler', 'Ventoinha', 'Monitor', 'Teclado',
            'Mouse', 'Mousepad', 'Headset', 'Microfone', 'Webcam',
            'Caixa de Som', 'Mesa', 'Cadeira', 'Braço Articulado', 'Cabo',
            'Extra 1', 'Extra 2'
        ];

        const marcas = [
            'AMD', 'Intel', 'NVIDIA', 'ASUS', 'MSI', 'Gigabyte', 'ASRock',
            'Corsair', 'Kingston', 'XPG', 'EVGA', 'Redragon', 'Logitech',
            'Razer', 'HyperX', 'BenQ', 'AOC', 'Dell', 'LG', 'Fifine',
            'Mancer', 'Zotac', 'Palit', 'Galax', 'Duex', 'HP', 'JBL',
            'Attack Shark', 'Ajazz', 'T-Dagger', 'PNY', 'Team Group',
            'Lenovo', 'Intelbras'
        ];

        const cores = [
            'Preto', 'Branco', 'Prata', 'Cinza', 'Vermelho', 'Azul', 'Verde',
            'Amarelo', 'Laranja', 'Roxo', 'Rosa', 'Dourado', 'Cobre',
            'Transparente', 'RGB', 'ARGB', 'Preto/Branco', 'Branco/Preto'
        ];

        const compatibilidades = [
            'AM4', 'AM5', 'LGA1700', 'LGA1851', 'DDR4', 'DDR5',
            'PCIe 3.0', 'PCIe 4.0', 'PCIe 5.0', 'SATA III', 'M.2',
            'NVMe', 'ATX', 'Micro-ATX', 'Mini-ITX', 'E-ATX', 'SFX',
            '120mm', '140mm', 'HDMI', 'HDMI 2.1', 'DisplayPort',
            'DisplayPort 1.4', 'USB', 'USB 2.0', 'USB 3.0', 'USB-C',
            'Bluetooth', 'Wireless', 'P2', 'XLR', 'PCIe', 'VESA 75x75',
            'VESA 100x100', 'Bivolt', '110V', '220V'
        ];

        const lojas = [
            'KaBuM!', 'Pichau', 'TerabyteShop', 'Amazon', 'Mercado Livre',
            'Shopee', 'Magazine Luiza', 'Casas Bahia', 'Fast Shop',
            'Kalunga', 'ChipArt', 'GK Info Store', 'Patoloco', 'WAZ',
            'Oficina dos Bits', 'AliExpress Brasil'
        ];

        const rgbOpcoes = ['Não', 'RGB', 'ARGB'];
        const prioridades = ['Alta', 'Média', 'Baixa', 'Essencial', 'Futuro Upgrade'];
        const statusOpcoes = [
            'Comprando', 'Pesquisando', 'Encontrado', 'Em promoção',
            'Aguardando Dinheiro', 'Carrinho', 'Enviado', 'Entregue',
            'Comprado', 'Instalado', 'Testado', 'Troca/Upgrade futuro',
            'Cancelado', 'Planejando', 'Pronto'
        ];
        const compativelOpcoes = ['Sim', 'Não'];

        // ============================================================
        // ESTADO
        // ============================================================

        let linhas = [];
        let contadorId = 0;
        let camposInvalidos = {};
        let todosMarcados = false;

        function carregarDados() {
            const saved = localStorage.getItem('orcamento_pc_linhas');
            if (saved) {
                try {
                    linhas = JSON.parse(saved);
                    contadorId = linhas.reduce((max, l) => Math.max(max, l.id || 0), 0) + 1;
                    return true;
                } catch (e) {
                    console.error('Erro ao carregar dados:', e);
                }
            }
            return false;
        }

        function salvarDados() {
            localStorage.setItem('orcamento_pc_linhas', JSON.stringify(linhas));
        }

        // ============================================================
        // RENDER
        // ============================================================

        function renderizarTabela() {
            const tbody = document.getElementById('tabelaBody');
            if (!tbody) return;

            if (linhas.length === 0) {
                tbody.innerHTML = `
                        <tr>
                            <td colspan="19" style="text-align:center; padding:40px; color:var(--text-muted); font-size:15px;">
                                🖥️ Nenhum componente adicionado. Clique em "Adicionar Linha" para começar.
                            </td>
                        </tr>
                    `;
                document.getElementById('totalLinhas').textContent = '0 componentes';
                atualizarResumo();
                atualizarSelecionadosCount();
                atualizarBotaoToggle();
                return;
            }

            let html = '';
            linhas.forEach((linha, index) => {
                const num = index + 1;
                const checked = linha.selecionado ? 'checked' : '';
                const inv = camposInvalidos[linha.id] || {};

                html += `
                        <tr class="${linha.selecionado ? 'selecionado' : ''}">
                            <td style="text-align:center; font-weight:600; color:var(--text-muted);">${num}</td>
                            <td class="checkbox-cell">
                                <input type="checkbox" class="linha-checkbox" data-id="${linha.id}" ${checked} onchange="toggleLinha(${linha.id})" />
                            </td>
                            <td>${categoriaSelect(linha.categoria, linha.id, inv.categoria)}</td>
                            <td>${marcaSelect(linha.marca, linha.id, inv.marca)}</td>
                            <td>${campoTexto(linha.modelo, linha.id, 'modelo', 'Ex: Ryzen 5 5600', inv.modelo, 100)}</td>
                            <td>${compatibilidadeSelect(linha.compatibilidade, linha.id, inv.compatibilidade)}</td>
                            <td>${campoTexto(linha.garantia, linha.id, 'garantia', 'Ex: 12 meses', false, 50)}</td>
                            <td>${lojaSelect(linha.loja, linha.id, inv.loja)}</td>
                            <td>${campoTexto(linha.link, linha.id, 'link', 'https://...', false, 200)}</td>
                            <td>${rgbSelect(linha.rgb, linha.id, false)}</td>
                            <td>${corSelect(linha.cor, linha.id, false)}</td>
                            <td>${campoNumero(linha.quantidade, linha.id, 'quantidade', inv.quantidade)}</td>
                            <td>${campoValor(linha.valor, linha.id, inv.valor)}</td>
                            <td>${prioridadeSelect(linha.prioridade, linha.id, false)}</td>
                            <td>${statusSelect(linha.status, linha.id, false)}</td>
                            <td>${campoData(linha.dataCompra, linha.id)}</td>
                            <td>${campoTexto(linha.observacoes, linha.id, 'observacoes', 'Obs...', false, 300)}</td>
                            <td>${compativelSelect(linha.compativel, linha.id)}</td>
                            <td>
                                <div class="row-actions">
                                    <button class="btn btn-primary btn-sm" onclick="duplicarLinha(${linha.id})">📋</button>
                                    <button class="btn btn-danger btn-sm" onclick="excluirLinha(${linha.id})">✕</button>
                                </div>
                            </td>
                        </tr>
                    `;
            });

            tbody.innerHTML = html;
            document.getElementById('totalLinhas').textContent = `${linhas.length} componentes`;
            atualizarResumo();
            salvarDados();
            atualizarSelectAll();
            atualizarSelecionadosCount();
            atualizarBotaoToggle();
        }

        // ============================================================
        // HELPERS DE CAMPOS
        // ============================================================

        function campoTexto(valor, id, campo, placeholder, invalido, maxLength) {
            const classe = invalido ? 'invalido' : '';
            const val = valor || '';
            return `<input type="text" value="${escapeHtml(val)}" data-id="${id}" data-campo="${campo}" 
                        oninput="atualizarCampo(${id}, '${campo}', this.value)" 
                        placeholder="${placeholder}" maxlength="${maxLength || 100}" 
                        class="${classe}" />`;
        }

        function campoNumero(valor, id, campo, invalido) {
            const classe = invalido ? 'invalido' : '';
            const val = campo === 'quantidade' ? (valor || 1) : (valor || 0);
            const min = campo === 'quantidade' ? 1 : 0;
            const step = campo === 'quantidade' ? 1 : 0.01;
            const width = campo === 'quantidade' ? '60px' : '80px';
            return `<input type="number" value="${val}" data-id="${id}" data-campo="${campo}" 
                        oninput="atualizarCampoNumero(${id}, '${campo}', this.value)" 
                        min="${min}" step="${step}" style="width:${width};" class="${classe}" />`;
        }

        function campoValor(valor, id, invalido) {
            const classe = invalido ? 'invalido' : '';
            const val = valor || 0;
            return `<input type="text" value="${formatarMoedaBRL(val)}" data-id="${id}" data-campo="valor" 
                        oninput="formatarValorCampo(this)" 
                        placeholder="Ex: R$ 1.500,00" style="width:80px;" class="${classe} input-money" />`;
        }

        function campoData(valor, id) {
            return `<input type="date" value="${valor || ''}" data-id="${id}" data-campo="dataCompra" 
                        onchange="atualizarCampo(${id}, 'dataCompra', this.value)" />`;
        }

        function gerarSelect(opcoes, valorAtual, id, campo, invalido, placeholder) {
            const classe = invalido ? 'invalido' : '';
            const listId = `list_${campo}_${id}`;
            const val = valorAtual || '';
            let html = `
                    <div class="datalist-wrapper">
                        <input type="text" list="${listId}" value="${escapeHtml(val)}" 
                               data-id="${id}" data-campo="${campo}" 
                               oninput="atualizarCampo(${id}, '${campo}', this.value)" 
                               placeholder="${placeholder || 'Digite ou selecione...'}" 
                               class="${classe}" />
                        <datalist id="${listId}">
                `;
            opcoes.forEach(op => {
                html += `<option value="${escapeHtml(op)}">`;
            });
            html += `</datalist></div>`;
            return html;
        }

        function categoriaSelect(valor, id, invalido) {
            return gerarSelect(categorias, valor, id, 'categoria', invalido, 'Digite ou selecione...');
        }

        function marcaSelect(valor, id, invalido) {
            return gerarSelect(marcas, valor, id, 'marca', invalido, 'Digite ou selecione...');
        }

        function compatibilidadeSelect(valor, id, invalido) {
            return gerarSelect(compatibilidades, valor, id, 'compatibilidade', invalido, 'Digite ou selecione...');
        }

        function lojaSelect(valor, id, invalido) {
            return gerarSelect(lojas, valor, id, 'loja', invalido, 'Digite ou selecione...');
        }

        function rgbSelect(valor, id, invalido) {
            return gerarSelect(rgbOpcoes, valor, id, 'rgb', invalido, 'Selecione...');
        }

        function corSelect(valor, id, invalido) {
            return gerarSelect(cores, valor, id, 'cor', invalido, 'Digite ou selecione...');
        }

        function prioridadeSelect(valor, id, invalido) {
            return gerarSelect(prioridades, valor, id, 'prioridade', invalido, 'Selecione...');
        }

        function statusSelect(valor, id, invalido) {
            return gerarSelect(statusOpcoes, valor, id, 'status', invalido, 'Selecione...');
        }

        function compativelSelect(valor, id) {
            let html = `<select data-id="${id}" data-campo="compativel" onchange="atualizarCampo(${id}, 'compativel', this.value)">`;
            html += `<option value="">Selecione...</option>`;
            compativelOpcoes.forEach(op => {
                const selected = op === valor ? 'selected' : '';
                html += `<option value="${escapeHtml(op)}" ${selected}>${escapeHtml(op)}</option>`;
            });
            html += `</select>`;
            return html;
        }

        // ============================================================
        // FUNÇÕES DE MANIPULAÇÃO
        // ============================================================

        function escapeHtml(text) {
            if (!text) return '';
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        function criarLinha() {
            return {
                id: contadorId++,
                selecionado: false,
                categoria: '',
                marca: '',
                modelo: '',
                compatibilidade: '',
                garantia: '',
                loja: '',
                link: '',
                rgb: '',
                cor: '',
                quantidade: 1,
                valor: 0,
                prioridade: '',
                status: '',
                dataCompra: '',
                observacoes: '',
                compativel: ''
            };
        }

        function adicionarLinha() {
            linhas.push(criarLinha());
            salvarDados();
            renderizarTabela();
            showToast('➕', 'Nova linha adicionada!');
        }

        function duplicarLinha(id) {
            const index = linhas.findIndex(l => l.id === id);
            if (index === -1) return;
            const nova = JSON.parse(JSON.stringify(linhas[index]));
            nova.id = contadorId++;
            nova.selecionado = false;
            linhas.splice(index + 1, 0, nova);
            salvarDados();
            renderizarTabela();
            showToast('📋', 'Linha duplicada!');
        }

        function excluirLinha(id) {
            if (!confirm('Excluir esta linha?')) return;
            linhas = linhas.filter(l => l.id !== id);
            delete camposInvalidos[id];
            salvarDados();
            renderizarTabela();
            showToast('🗑️', 'Linha excluída!');
        }

        function excluirSelecionados() {
            const selecionados = linhas.filter(l => l.selecionado);
            if (selecionados.length === 0) {
                showToast('⚠️', 'Nenhuma linha selecionada!');
                return;
            }
            if (!confirm(`Excluir ${selecionados.length} linha(s) selecionada(s)?`)) return;
            selecionados.forEach(l => delete camposInvalidos[l.id]);
            linhas = linhas.filter(l => !l.selecionado);
            salvarDados();
            renderizarTabela();
            showToast('🗑️', `${selecionados.length} linha(s) excluída(s)!`);
        }

        function limparTabela() {
            if (linhas.length === 0) {
                showToast('⚠️', 'Tabela já está vazia!');
                return;
            }
            if (!confirm('Limpar TODAS as linhas? Esta ação não pode ser desfeita!')) return;
            linhas = [];
            camposInvalidos = {};
            salvarDados();
            renderizarTabela();
            showToast('🧹', 'Tabela limpa!');
        }

        function toggleLinha(id) {
            const linha = linhas.find(l => l.id === id);
            if (linha) {
                linha.selecionado = !linha.selecionado;
                renderizarTabela();
            }
        }

        function toggleAllCheckboxes() {
            const checked = document.getElementById('selectAll').checked;
            linhas.forEach(l => l.selecionado = checked);
            renderizarTabela();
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
            renderizarTabela();

            if (allSelected) {
                showToast('⬜', 'Todos desmarcados!');
            } else {
                showToast('☑️', 'Todos marcados!');
            }
        }

        // ============================================================
        // ATUALIZAR CAMPO
        // ============================================================

        function atualizarCampo(id, campo, valor) {
            const linha = linhas.find(l => l.id === id);
            if (linha) {
                linha[campo] = valor;
                if (camposInvalidos[id] && camposInvalidos[id][campo]) {
                    delete camposInvalidos[id][campo];
                    if (Object.keys(camposInvalidos[id]).length === 0) {
                        delete camposInvalidos[id];
                    }
                    const input = document.querySelector(
                        `input[data-id="${id}"][data-campo="${campo}"], select[data-id="${id}"][data-campo="${campo}"]`);
                    if (input) {
                        input.classList.remove('invalido');
                    }
                }
                salvarDados();
                atualizarResumo();
            }
        }

        function atualizarCampoNumero(id, campo, valor) {
            const linha = linhas.find(l => l.id === id);
            if (linha) {
                const num = parseFloat(valor);
                linha[campo] = (campo === 'quantidade' ? (num > 0 ? num : 1) : (num >= 0 ? num : 0));
                if (camposInvalidos[id] && camposInvalidos[id][campo]) {
                    delete camposInvalidos[id][campo];
                    if (Object.keys(camposInvalidos[id]).length === 0) {
                        delete camposInvalidos[id];
                    }
                    const input = document.querySelector(`input[data-id="${id}"][data-campo="${campo}"]`);
                    if (input) {
                        input.classList.remove('invalido');
                    }
                }
                salvarDados();
                atualizarResumo();
            }
        }

        // ============================================================
        // VALIDAÇÃO - CAMPOS OBRIGATÓRIOS
        // ============================================================

        function getCamposInvalidos(linha) {
            const inv = {};
            if (!linha.categoria || linha.categoria.trim().length < 2) inv.categoria = true;
            if (!linha.marca || linha.marca.trim().length < 2) inv.marca = true;
            if (!linha.modelo || linha.modelo.trim().length < 2) inv.modelo = true;
            if (!linha.compatibilidade || linha.compatibilidade.trim().length < 2) inv.compatibilidade = true;
            if (!linha.loja || linha.loja.trim().length < 2) inv.loja = true;
            if (!linha.quantidade || linha.quantidade < 1) inv.quantidade = true;
            return inv;
        }

        function validarLinhas(apenasSelecionados) {
            const erros = [];
            const quantidadeZero = [];
            camposInvalidos = {};

            const linhasParaValidar = apenasSelecionados ? linhas.filter(l => l.selecionado) : linhas;

            if (linhasParaValidar.length === 0) {
                alert('⚠️ Nenhum item selecionado para enviar!');
                return false;
            }

            linhasParaValidar.forEach((l, index) => {
                const num = index + 1;

                if (!l.quantidade || l.quantidade < 1) {
                    quantidadeZero.push(`Linha ${num}: Quantidade`);
                }

                const inv = getCamposInvalidos(l);
                if (Object.keys(inv).length > 0) {
                    camposInvalidos[l.id] = inv;
                    const nomes = {
                        categoria: 'Categoria',
                        marca: 'Marca',
                        modelo: 'Modelo/Nome',
                        compatibilidade: 'Compatibilidade',
                        loja: 'Loja',
                        quantidade: 'Quantidade'
                    };
                    Object.keys(inv).forEach(campo => {
                        erros.push(`Linha ${num}: ${nomes[campo] || campo}`);
                    });
                }
            });

            if (quantidadeZero.length > 0) {
                let msg = '⚠️ Os seguintes campos de Quantidade estão com valor 0:\n\n';
                msg += quantidadeZero.join('\n');
                msg += '\n\n⚠️ Por favor, preencha a quantidade com um valor maior que 0.';
                alert(msg);
                renderizarTabela();
                return false;
            }

            if (erros.length > 0) {
                let msg = '❌ Os seguintes campos obrigatórios estão vazios ou inválidos:\n\n';
                msg += erros.join('\n');
                msg += '\n\n⚠️ Por favor, preencha todos os campos obrigatórios antes de continuar.';
                alert(msg);
                renderizarTabela();
                return false;
            }

            return true;
        }

        // ============================================================
        // RESUMO COM CORES
        // ============================================================

        function atualizarResumo() {
            const total = linhas.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) || 1), 0);
            const inputOrcamento = document.getElementById('orcamentoMaximo');
            const orcamento = getValorMoeda(inputOrcamento);

            document.getElementById('totalAtual').textContent = formatarMoedaBRL(total);
            document.getElementById('orcamentoMaximoDisplay').textContent = formatarMoedaBRL(orcamento);

            const sobrou = orcamento - total;
            const passou = total - orcamento;

            const sobrouEl = document.getElementById('sobrou');
            const passouEl = document.getElementById('passou');

            if (orcamento === 0) {
                sobrouEl.textContent = `⚠️ R$ 0,00`;
                sobrouEl.className = 'valor neutro';
                passouEl.textContent = `⚠️ R$ 0,00`;
                passouEl.className = 'valor neutro';
            } else if (sobrou >= 0) {
                if (sobrou <= orcamento * 0.1) {
                    sobrouEl.textContent = `⚠️ ${formatarMoedaBRL(sobrou)}`;
                    sobrouEl.className = 'valor neutro';
                } else {
                    sobrouEl.textContent = `✅ ${formatarMoedaBRL(sobrou)}`;
                    sobrouEl.className = 'valor positivo';
                }
                passouEl.textContent = `✅ R$ 0,00`;
                passouEl.className = 'valor positivo';
            } else {
                sobrouEl.textContent = `❌ R$ 0,00`;
                sobrouEl.className = 'valor negativo';
                passouEl.textContent = `❌ ${formatarMoedaBRL(passou)}`;
                passouEl.className = 'valor negativo';
            }

            const totalEl = document.getElementById('totalAtual');
            if (orcamento === 0) {
                totalEl.className = 'valor neutro';
            } else if (total > orcamento) {
                totalEl.className = 'valor negativo';
            } else if (total <= orcamento * 0.8) {
                totalEl.className = 'valor positivo';
            } else {
                totalEl.className = 'valor neutro';
            }
        }

        // ============================================================
        // CONFIRMAR E ENVIAR - APENAS SELECIONADOS
        // ============================================================

        function confirmarEnviar() {
            const selecionados = linhas.filter(l => l.selecionado);
            const naoSelecionados = linhas.filter(l => !l.selecionado);

            if (selecionados.length === 0) {
                showToast('⚠️', 'Selecione pelo menos um item para enviar!');
                return;
            }

            if (naoSelecionados.length > 0) {
                const msg = `⚠️ Ainda existem ${naoSelecionados.length} item(ns) que não foram selecionados.\n\nDeseja prosseguir apenas com os ${selecionados.length} item(ns) selecionados?`;
                if (!confirm(msg)) {
                    return;
                }
            }

            if (!validarLinhas(true)) {
                return;
            }

            selecionados.forEach(l => {
                if (l.valor === undefined || l.valor === null || l.valor === '') {
                    l.valor = 0;
                }
            });

            const inputOrcamento = document.getElementById('orcamentoMaximo');
            const orcamento = getValorMoeda(inputOrcamento);

            const dados = {
                linhas: selecionados,
                orcamentoMaximo: orcamento,
                total: selecionados.reduce((sum, l) => sum + (parseFloat(l.valor) || 0) * (parseInt(l.quantidade) || 1), 0),
                data: new Date().toISOString()
            };

            localStorage.setItem('orcamento_pc_atual', JSON.stringify(dados));

            const historico = JSON.parse(localStorage.getItem('orcamento_pc_historico') || '[]');
            historico.push({
                ...dados,
                id: Date.now(),
                data: new Date().toISOString()
            });
            localStorage.setItem('orcamento_pc_historico', JSON.stringify(historico));

            showToast('✅', `${selecionados.length} item(ns) enviado(s) para Detalhes!`);

            setTimeout(() => {
                window.location.href = 'detalhes.html';
            }, 800);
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

        if (!carregarDados()) {
            const exemplos = [
                { categoria: 'Processador', marca: 'AMD', modelo: 'Ryzen 7 5700X', compatibilidade: 'AM4', loja: 'KaBuM!',
                    link: 'https://www.kabum.com.br', rgb: 'Não', cor: 'Preto',
                    quantidade: 1, valor: 1899.00, prioridade: 'Alta', status: 'Pesquisando', dataCompra: '2026-01-15' },
                { categoria: 'Placa de Vídeo', marca: 'NVIDIA', modelo: 'RTX 4060 Ti', compatibilidade: 'PCIe 4.0',
                    loja: 'Pichau', link: 'https://www.pichau.com.br', rgb: 'RGB', cor: 'Preto',
                    quantidade: 1, valor: 3499.00, prioridade: 'Alta', status: 'Comprando', dataCompra: '2026-01-20' },
                { categoria: 'Memória RAM', marca: 'Corsair', modelo: 'Vengeance LPX 32GB (2x16)',
                    compatibilidade: 'DDR4', loja: 'Amazon', link: 'https://www.amazon.com.br', rgb: 'Não',
                    cor: 'Preto', quantidade: 1, valor: 899.00, prioridade: 'Média', status: 'Encontrado',
                    dataCompra: '2026-01-10' },
                { categoria: 'SSD', marca: 'Kingston', modelo: 'NV2 1TB M.2', compatibilidade: 'NVMe',
                    loja: 'TerabyteShop', link: 'https://www.terabyteshop.com.br', rgb: 'Não', cor: 'Preto',
                    quantidade: 1, valor: 459.00, prioridade: 'Média', status: 'Carrinho', dataCompra: '2026-01-18' },
                { categoria: 'Fonte', marca: 'Corsair', modelo: 'RM750e 750W', compatibilidade: 'ATX', loja: 'KaBuM!',
                    link: 'https://www.kabum.com.br', rgb: 'Não', cor: 'Preto',
                    quantidade: 1, valor: 759.00, prioridade: 'Alta', status: 'Pesquisando', dataCompra: '2026-01-22' },
                { categoria: 'Gabinete', marca: 'Redragon', modelo: 'Wideload Pro', compatibilidade: 'ATX',
                    loja: 'Pichau', link: 'https://www.pichau.com.br', rgb: 'ARGB', cor: 'Preto',
                    quantidade: 1, valor: 439.00, prioridade: 'Baixa', status: 'Planejando', dataCompra: '' }
            ];
            exemplos.forEach(ex => {
                const linha = criarLinha();
                Object.assign(linha, ex);
                linhas.push(linha);
            });
            salvarDados();
        }

        renderizarTabela();

        const orcamentoInput = document.getElementById('orcamentoMaximo');
        orcamentoInput.value = '';
        orcamentoInput.placeholder = 'Ex: R$ 3.000,00';

        console.log('🚀 index.html carregado');
        console.log(`📊 ${linhas.length} linhas carregadas`);
