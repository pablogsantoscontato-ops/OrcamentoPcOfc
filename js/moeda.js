// Formatação de dinheiro em padrão brasileiro, arredondando em centavos (evita erros de ponto flutuante)
function fmt2(valor) {
    var n = Number(valor);
    if (!isFinite(n)) n = 0;
    var centavos = Math.round(Math.abs(n) * 100 + 1e-9);
    var inteiro = Math.floor(centavos / 100);
    var dec = String(centavos % 100);
    if (dec.length < 2) dec = '0' + dec;
    return (n < 0 && centavos > 0 ? '-' : '') + String(inteiro).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + dec;
}
