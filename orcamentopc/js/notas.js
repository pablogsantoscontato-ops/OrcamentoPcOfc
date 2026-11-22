        // ============================================================
        // NOTAS - SALVAMENTO E CARREGAMENTO
        // ============================================================

        const LIMITE_CARACTERES = 2000;
        const notaTexto = document.getElementById('notaTexto');
        const contadorCaracteres = document.getElementById('contadorCaracteres');
        const statusSalvo = document.getElementById('statusSalvo');
        let timeoutSalvar = null;

        function carregarNota() {
            const notaSalva = localStorage.getItem('orcamento_pc_notas');
            if (notaSalva !== null) {
                notaTexto.value = notaSalva;
            } else {
                notaTexto.value = '';
            }
            atualizarContador();
            statusSalvo.textContent = '💾 Carregado';
            setTimeout(() => {
                statusSalvo.textContent = '💾 Salvo';
            }, 1000);
        }

        function salvarNota() {
            atualizarContador();

            const texto = notaTexto.value;
            if (texto.length > LIMITE_CARACTERES) {
                notaTexto.value = texto.substring(0, LIMITE_CARACTERES);
                atualizarContador();
                showToast('⚠️', 'Limite de 2000 caracteres atingido!');
                return;
            }

            clearTimeout(timeoutSalvar);
            statusSalvo.textContent = '⏳ Salvando...';

            timeoutSalvar = setTimeout(() => {
                localStorage.setItem('orcamento_pc_notas', notaTexto.value);
                statusSalvo.textContent = '💾 Salvo';
            }, 500);
        }

        function atualizarContador() {
            const texto = notaTexto.value;
            const tamanho = texto.length;
            const limite = LIMITE_CARACTERES;

            contadorCaracteres.textContent = `${tamanho} / ${limite}`;

            if (tamanho > limite * 0.9) {
                contadorCaracteres.className = 'contador limite';
            } else {
                contadorCaracteres.className = 'contador';
            }
        }

        // ============================================================
        // COPIAR NOTA
        // ============================================================

        function copiarNota() {
            const texto = notaTexto.value;
            if (!texto || texto.trim() === '') {
                showToast('⚠️', 'Não há nada para copiar!');
                return;
            }

            navigator.clipboard.writeText(texto).then(() => {
                showToast('📋', 'Nota copiada para a área de transferência!');
            }).catch(() => {
                notaTexto.select();
                document.execCommand('copy');
                showToast('📋', 'Nota copiada para a área de transferência!');
            });
        }

        // ============================================================
        // EXCLUIR NOTA
        // ============================================================

        function excluirNota() {
            const texto = notaTexto.value;
            if (!texto || texto.trim() === '') {
                showToast('⚠️', 'A nota já está vazia!');
                return;
            }

            if (!confirm('Tem certeza que deseja excluir toda a nota?\n\nEsta ação não pode ser desfeita!')) {
                return;
            }

            notaTexto.value = '';
            localStorage.removeItem('orcamento_pc_notas');
            atualizarContador();
            statusSalvo.textContent = '🗑️ Excluída';
            showToast('🗑️', 'Nota excluída com sucesso!');
        }

        // ============================================================
        // GERAR TEXTO PARA EXPORTAÇÃO
        // ============================================================

        function gerarTextoExportacao() {
            const texto = notaTexto.value;
            if (!texto || texto.trim() === '') {
                showToast('⚠️', 'Não há conteúdo para exportar!');
                return;
            }

            const dataStr = new Date().toLocaleString('pt-BR');
            const linhas = texto.split('\n').length;
            const caracteres = texto.length;

            let output = '';
            output += 'MINHAS NOTAS\n';
            output += '='.repeat(50) + '\n\n';
            output += `Gerado em: ${dataStr}\n`;
            output += `Total de linhas: ${linhas}\n`;
            output += `Total de caracteres: ${caracteres}\n\n`;
            output += '-' .repeat(50) + '\n\n';
            output += texto + '\n\n';
            output += '-'.repeat(50) + '\n';
            output += 'Orcamento PC v1.0 - Todos os dados sao locais\n';
            output += 'Feito por Pablo Gonçalves Santos\n';

            mostrarTextoExportacao(output);
            showToast('📝', 'Texto gerado com sucesso!');
        }

        function mostrarTextoExportacao(texto) {
            const container = document.querySelector('.card');

            let textoFormatado = texto.replace(/\n/g, '<br>');
            textoFormatado = textoFormatado.replace(/ /g, '&nbsp;');
            textoFormatado = textoFormatado.replace(/(Feito por Pablo Gonçalves Santos)/g,
                '<span class="credito-destaque">$1</span>');

            let html = `
                        <div style="margin-top: 16px;">
                            <div style="display: flex; gap: 12px; margin-bottom: 12px; flex-wrap: wrap;">
                                <button class="btn btn-success" onclick="copiarTextoExportado()">📋 Copiar Texto</button>
                                <button class="btn btn-primary" onclick="baixarTextoExportado()">💾 Baixar TXT</button>
                                <button class="btn btn-outline" onclick="fecharTextoExportado()">✕ Fechar</button>
                            </div>
                            <div class="export-text" id="exportTextArea">
                                ${textoFormatado}
                            </div>
                        </div>
                        `;

            window._textoExportacao = texto;

            const textareaWrapper = container.querySelector('.textarea-wrapper');
            if (textareaWrapper) {
                textareaWrapper.style.display = 'none';
            }

            const infoFooter = container.querySelector('div[style*="background:var(--bg-input)"]');
            if (infoFooter) {
                infoFooter.style.display = 'none';
            }

            const existingText = container.querySelector('.export-text');
            if (existingText) {
                existingText.parentElement.innerHTML = html;
            } else {
                container.innerHTML += html;
            }
        }

        function copiarTextoExportado() {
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

        function baixarTextoExportado() {
            const texto = window._textoExportacao;
            if (!texto) {
                showToast('⚠️', 'Nenhum texto para baixar!');
                return;
            }
            const blob = new Blob([texto], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `minhas_notas.txt`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('💾', 'Arquivo baixado com sucesso!');
        }

        function fecharTextoExportado() {
            location.reload();
        }

        // ============================================================
        // EXPORTAÇÃO PDF
        // ============================================================

        function exportarPDF() {
            const texto = notaTexto.value;
            if (!texto || texto.trim() === '') {
                showToast('⚠️', 'Não há conteúdo para exportar!');
                return;
            }

            showToast('⏳', 'Gerando PDF...');

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = function() {
                gerarPDFNota(texto);
            };
            script.onerror = function() {
                showToast('❌', 'Erro ao carregar biblioteca PDF. Verifique sua conexão.');
            };
            document.head.appendChild(script);
        }

        function gerarPDFNota(texto) {
            try {
                const { jsPDF } = window.jspdf;
                const doc = new jsPDF('p', 'pt', 'a4');
                const pageWidth = doc.internal.pageSize.getWidth();
                const margin = 50;
                const maxWidth = pageWidth - margin - 20;
                let y = 50;
                const dataStr = new Date().toLocaleString('pt-BR');
                const linhas = texto.split('\n').length;
                const caracteres = texto.length;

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

                // Título
                doc.setFontSize(16);
                doc.setFont('helvetica', 'bold');
                doc.text('MINHAS NOTAS', pageWidth / 2, y, { align: 'center' });
                y += 16;

                // Linha separadora
                doc.setFontSize(10);
                doc.setFont('helvetica', 'normal');
                doc.line(margin, y, pageWidth - margin, y);
                y += 16;

                // Informações
                doc.text(`Gerado em: ${dataStr}`, margin, y);
                y += 14;
                doc.text(`Total de linhas: ${linhas}`, margin, y);
                y += 14;
                doc.text(`Total de caracteres: ${caracteres}`, margin, y);
                y += 16;

                // Linha separadora
                doc.line(margin, y, pageWidth - margin, y);
                y += 16;

                // Conteúdo da nota (sem números)
                const lines = doc.splitTextToSize(texto, maxWidth);
                lines.forEach((line) => {
                    verificarPagina(20);
                    doc.text(line, margin, y);
                    y += 14;
                });

                // Rodapé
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

                doc.save('minhas_notas.pdf');
                showToast('✅', 'PDF exportado com sucesso!');

            } catch (e) {
                console.error('Erro no PDF:', e);
                showToast('❌', 'Erro ao gerar PDF: ' + e.message);
            }
        }

        // ============================================================
        // SALVAR AO SAIR DA PÁGINA
        // ============================================================

        window.addEventListener('beforeunload', function() {
            localStorage.setItem('orcamento_pc_notas', notaTexto.value);
        });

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
            toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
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
        // NAV - DROPDOWN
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

        carregarNota();
        console.log('📝 notas.html carregado');
