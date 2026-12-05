// ============================================================
// TRANSIÇÃO ENTRE PÁGINAS
// Fade suave ao sair e ao entrar em cada página
// ============================================================
(function () {
    var root = document.documentElement;
    var KEY = 'pt-transicao';
    var reduzir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saindo = false;

    // Entrada: se veio de outra página do site, revela
    try {
        if (!reduzir && sessionStorage.getItem(KEY) === '1') {
            root.classList.add('pt-enter');
            setTimeout(function () { root.classList.remove('pt-enter'); }, 500);
        }
        sessionStorage.removeItem(KEY);
    } catch (e) {}

    // Saída
    function irParaPagina(url) {
        if (saindo) return;
        if (reduzir) { window.location.href = url; return; }
        saindo = true;
        try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
        root.classList.add('pt-leave');
        setTimeout(function () { window.location.href = url; }, 200);
    }
    window.irParaPagina = irParaPagina;

    document.addEventListener('click', function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        var href = a.getAttribute('href');
        if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(href)) return;
        var url = new URL(a.href, window.location.href);
        if (url.origin !== window.location.origin && url.protocol !== 'file:') return;
        if (!/\.html?$/i.test(url.pathname)) return;
        if (url.pathname === window.location.pathname) return;
        e.preventDefault();
        irParaPagina(a.href);
    });

    // Botão "voltar" do navegador (cache de página)
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) {
            saindo = false;
            root.classList.remove('pt-leave', 'pt-enter');
        }
    });
})();
