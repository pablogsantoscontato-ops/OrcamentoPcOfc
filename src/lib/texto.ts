// Utilidades de texto usadas pela busca, pelo Atlas e pela compatibilidade.

/** minúsculas, sem acentos, só letras/números/espaços. */
export function normalizar(texto: unknown): string {
  return String(texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.\s]/g, " ")
    .replace(/(\d)\.(\d)/g, "$1 $2")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Distância de edição (Levenshtein) com limite para ser rápida. */
export function distancia(a: string, b: string, limite = 3): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > limite) return limite + 1;
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    let menor = i;
    for (let j = 1; j <= b.length; j++) {
      const custo = a[i - 1] === b[j - 1] ? 0 : 1;
      const v = Math.min(
        (anterior[j] ?? 0) + 1,
        (atual[j - 1] ?? 0) + 1,
        (anterior[j - 1] ?? 0) + custo,
      );
      atual.push(v);
      if (v < menor) menor = v;
    }
    if (menor > limite) return limite + 1;
    anterior = atual;
  }
  return anterior[b.length] ?? limite + 1;
}

/**
 * true quando a palavra digitada "parece" a palavra do texto:
 * começo igual (3+ letras), 1 erro de digitação, ou 2 erros em palavras longas.
 */
export function parecido(digitada: string, palavra: string): boolean {
  if (!digitada || !palavra) return false;
  if (digitada === palavra) return true;
  if (digitada.length >= 3 && palavra.startsWith(digitada)) return true;
  if (digitada.length < 4) return false;
  const lim = digitada.length >= 7 ? 2 : 1;
  return distancia(digitada, palavra, lim) <= lim;
}

export function palavras(texto: string): string[] {
  return normalizar(texto).split(" ").filter(Boolean);
}
