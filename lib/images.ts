export function portrait(
  data: string | undefined,
  x: number,
  y: number,
  w: number,
  id: string,
) {
  if (!data || !/^[\da-z+/]+=*$/i.test(data)) return "";
  return `<defs><clipPath id="${id}"><circle cx="${x + w / 2}" cy="${y + w / 2}" r="${w / 2}"/></clipPath></defs><image x="${x}" y="${y}" width="${w}" height="${w}" clip-path="url(#${id})" href="data:image/png;base64,${data}"/>`;
}

export function city(weeks: number[][], color: string, square = false) {
  const source = weeks.slice(-26),
    values = source.flat(),
    peak = Math.max(...values, 1);
  // Isometric unit vectors (17, 4.65) and (−17, 4.65) share one origin.
  // Draw each solid from back to front, with the side faces touching the floor.
  const dx = 17,
    dy = square ? 8.5 : 4.65,
    origin = 300 - ((source.length - 7) * dx) / 2;
  const x = (i: number, j: number) => origin + (i - j) * dx;
  const y = (i: number, j: number) => (square ? 202 : 132) + (i + j) * dy;
  const xyz = (i: number, j: number, z = 0) =>
    x(i, j) + "," + (y(i, j) - z).toFixed(2);
  const face = (points: string[], shade: number) => {
    const polygon = points.join(" ");
    return `<polygon points="${polygon}" fill="${color}"/><polygon points="${polygon}" fill="${shade < 0 ? "#10151e" : "#fff"}" opacity="${Math.abs(shade)}"/>`;
  };
  let result = "";
  for (let depth = 0; depth < source.length + 6; depth++) {
    for (let j = 0; j < 7; j++) {
      const i = depth - j;
      if (i < 0 || i >= source.length) continue;
      const n = source[i][j],
        height = n ? 6 + (square ? 83 : 46) * Math.sqrt(n / peak) : 0;
      const left = xyz(i, j + 1, height),
        center = xyz(i + 1, j + 1, height),
        right = xyz(i + 1, j, height);
      if (height > 0 || j === 6)
        result += face(
          [left, center, xyz(i + 1, j + 1, -4), xyz(i, j + 1, -4)],
          -0.24,
        );
      if (height > 0 || i === source.length - 1)
        result += face(
          [center, right, xyz(i + 1, j, -4), xyz(i + 1, j + 1, -4)],
          -0.48,
        );
      result += face(
        [xyz(i, j, height), right, center, left],
        n ? 0.09 : -0.69,
      );
    }
  }
  return result;
}
