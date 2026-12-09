/** Rola suavemente até o catálogo da página inicial (âncora #catalogo). */
export function scrollToCatalog() {
  requestAnimationFrame(() =>
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
  )
}
