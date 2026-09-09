export function shuffleOptions<T>(options: readonly T[], random: () => number = Math.random): T[] {
  const shuffled = [...options];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }

  // Evita que una pregunta parezca no mezclada por una permutación aleatoria idéntica.
  if (shuffled.length > 1 && shuffled.every((option, index) => option === options[index])) {
    [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
  }

  return shuffled;
}
