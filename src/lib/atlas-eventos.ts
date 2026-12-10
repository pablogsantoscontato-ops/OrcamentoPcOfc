/** Abre o chat do Atlas de qualquer página (e, se houver, já envia uma pergunta). */
export const EVENTO_ABRIR_ATLAS = "pco:abrir-atlas";

export function abrirAtlas(pergunta = "") {
  window.dispatchEvent(new CustomEvent<string>(EVENTO_ABRIR_ATLAS, { detail: pergunta }));
}
