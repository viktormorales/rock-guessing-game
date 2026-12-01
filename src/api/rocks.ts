
const API_URL = 'https://api.viktormorales.com/api/v2/rock';

export interface Rock {
  id: number;
  slug: string;
  title: {
    rendered: string;
  };
  content: {
    rendered: string;
  };
  image_url: string;
  origin: string;
  kind: string;
  textures: string;
  compositions: string;
}

export async function getRocks(): Promise<Rock[]> {
  const allRocks: Rock[] = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${API_URL}?per_page=100&page=${page}`
    );

    if (!response.ok) {
      throw new Error(
        `Error al obtener rocas: ${response.status}`
      );
    }

    const rocks: Rock[] = await response.json();

    allRocks.push(...rocks);

    if (rocks.length < 100) break;

    page++;
  }

  return allRocks;
}
