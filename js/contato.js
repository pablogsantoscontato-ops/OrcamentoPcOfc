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
        // CONTADOR DE CARACTERES
        // ============================================================

        const campos = [
            { id: 'nome', max: 60, counterId: 'nomeCounter', countId: 'nomeCount' },
            { id: 'email', max: 100, counterId: 'emailCounter', countId: 'emailCount' },
            { id: 'assunto', max: 80, counterId: 'assuntoCounter', countId: 'assuntoCount' },
            { id: 'mensagem', max: 1000, counterId: 'mensagemCounter', countId: 'mensagemCount' }
        ];

        campos.forEach(campo => {
            const input = document.getElementById(campo.id);
            const counter = document.getElementById(campo.counterId);
            const countLabel = document.getElementById(campo.countId);

            input.addEventListener('input', function() {
                const tamanho = this.value.length;
                const max = campo.max;

                counter.textContent = tamanho;
                countLabel.textContent = `${tamanho} / ${max}`;

                // Remove classe limite se existir
                counter.classList.remove('limite');
                countLabel.classList.remove('limite');
                this.classList.remove('limite-atingido');

                // Adiciona classe limite se ultrapassar 90%
                if (tamanho > max * 0.9) {
                    counter.classList.add('limite');
                    countLabel.classList.add('limite');
                }

                // Adiciona classe de limite atingido
                if (tamanho >= max) {
                    this.classList.add('limite-atingido');
                }
            });
        });

        // ============================================================
        // FORMULÁRIO
        // ============================================================

        const form = document.getElementById('contactForm');
        const submitBtn = document.getElementById('submitBtn');

        form.addEventListener('submit', (e) => {
            e.preventDefault();

            const nome = document.getElementById('nome').value.trim();
            const email = document.getElementById('email').value.trim();
            const assunto = document.getElementById('assunto').value.trim();
            const mensagem = document.getElementById('mensagem').value.trim();

            if (!nome || !email || !assunto || !mensagem) {
                showToast('⚠️', 'Preencha todos os campos obrigatórios');
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                showToast('⚠️', 'Digite um e-mail válido');
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = '⏳ Enviando...';

            setTimeout(() => {
                const contatos = JSON.parse(localStorage.getItem('orcamento_pc_contatos') || '[]');
                contatos.push({
                    nome,
                    email,
                    assunto,
                    mensagem,
                    data: new Date().toISOString()
                });
                localStorage.setItem('orcamento_pc_contatos', JSON.stringify(contatos));

                showToast('✅', 'Mensagem enviada com sucesso!');
                form.reset();

                // Resetar contadores
                campos.forEach(campo => {
                    const counter = document.getElementById(campo.counterId);
                    const countLabel = document.getElementById(campo.countId);
                    counter.textContent = '0';
                    countLabel.textContent = `0 / ${campo.max}`;
                    counter.classList.remove('limite');
                    countLabel.classList.remove('limite');
                    const input = document.getElementById(campo.id);
                    input.classList.remove('limite-atingido');
                });

                submitBtn.disabled = false;
                submitBtn.textContent = '📤 Enviar mensagem';
            }, 1200);
        });

        console.log('📧 contato.html carregado');
