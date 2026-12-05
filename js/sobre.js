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

        console.log('ℹ️ sobre.html carregado');
