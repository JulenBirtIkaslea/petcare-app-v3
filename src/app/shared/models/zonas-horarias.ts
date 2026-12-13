const frecuentes = ['Europe/Madrid', 'Atlantic/Canary', 'UTC'];
const otras = Intl.supportedValuesOf?.('timeZone') ?? [];

export function opcionesZonaHoraria(actual: unknown) {
  const zonas = new Set([...frecuentes, ...otras]);
  if (typeof actual === 'string' && actual) zonas.add(actual);
  return [...zonas].map(valor => ({ valor, etiqueta: valor }));
}
