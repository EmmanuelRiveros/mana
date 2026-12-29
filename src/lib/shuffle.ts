/** Una copia de la lista en otro orden, al azar. */
export function shuffle<T>(list: T[], random: () => number = Math.random): T[] {
  const result = [...list];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
