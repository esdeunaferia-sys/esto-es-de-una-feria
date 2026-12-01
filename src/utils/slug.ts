// El "slug" es el nombre corto de la feria en el link: /feria/<slug>.
// La base solo acepta minúsculas sin tilde, números y guiones (ej: feria-de-ana).

// Arma el slug a partir del nombre: "La Feria de Ñandú!" → "la-feria-de-nandu"
export function armarSlug(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // saca tildes (y la virgulilla de la ñ)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // todo lo que no sea letra o número → guion
    .replace(/^-+|-+$/g, ''); // sin guiones al principio ni al final
}

export function slugValido(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}
