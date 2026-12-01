
import type { Rock } from './api/rocks';

// ============================================
// CONFIGURACIÓN DEL JUEGO
// ============================================

export const POINTS_PER_ANSWER = 100;

// Opciones definidas manualmente en Pods
export const FIELD_OPTIONS = {
  origin: [
    'Ígnea',
    'Sedimentaria',
    'Metamórfica',
  ],

  kind: [
    'Volcánica / Extrusiva',
    'Plutónica / Intrusiva',
    'Detrítica',
    'Química',
    'Bioquímica',
    'Ninguna',
  ],

  textures: [
    'Fanerítica',
    'Afanítica',
    'Porfírica',
    'Vítrea',
    'Vesicular',
    'Piroclástica',
    'Clástica',
    'No clástica',
    'Foliada',
    'Sin foliación',
    'Ninguna',
  ],

  compositions: [
    'Granítica',
    'Basáltica',
    'Ninguna',
  ],
} as const;

// ============================================
// TIPOS
// ============================================

export const QUESTION_FIELDS = [
  'origin',
  'kind',
  'textures',
  'compositions',
] as const;

export type QuestionField =
  typeof QUESTION_FIELDS[number];

export type Answers = {
  name: number | null;
  origin: string | null;
  kind: string | null;
  textures: string | null;
  compositions: string | null;
};

export interface RoundResult {
  name: boolean;
  origin: boolean;
  kind: boolean;
  textures: boolean;
  compositions: boolean;
  score: number;
  correctAnswers: number;
  totalQuestions: number;
}

export interface RockQuestion {
  rock: Rock;
  nameOptions: Rock[];
}

// ============================================
// UTILIDADES
// ============================================

/**
 * Mezcla aleatoriamente los elementos de un array.
 */
export function shuffleOptions<T>(items: T[]): T[] {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    [shuffled[i], shuffled[j]] = [
      shuffled[j],
      shuffled[i],
    ];
  }

  return shuffled;
}

/**
 * Normaliza valores para comparar respuestas.
 * Ignora mayúsculas, espacios y acentos.
 */
export function normalizeValue(value: unknown): string {
  return String(value ?? '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/**
 * Selecciona una roca aleatoria.
 */
export function getRandomRock(rocks: Rock[]): Rock {
  if (rocks.length === 0) {
    throw new Error('No hay rocas disponibles.');
  }

  const index = Math.floor(Math.random() * rocks.length);

  return rocks[index];
}

// ============================================
// GENERACIÓN DE PREGUNTAS
// ============================================

/**
 * Genera cuatro opciones de nombres de rocas.
 * Incluye siempre la respuesta correcta.
 */
export function generateNameOptions(
  rocks: Rock[],
  correctRock: Rock
): Rock[] {
  const alternatives = rocks.filter(
    rock => rock.id !== correctRock.id
  );

  if (alternatives.length < 3) {
    throw new Error(
      'Se necesitan al menos cuatro rocas diferentes para generar las opciones.'
    );
  }

  const selectedAlternatives = shuffleOptions(alternatives)
    .slice(0, 3);

  return shuffleOptions([
    correctRock,
    ...selectedAlternatives,
  ]);
}

/**
 * Crea una pregunta completa.
 */
export function createQuestion(
  rocks: Rock[]
): RockQuestion {
  const rock = getRandomRock(rocks);

  return {
    rock,
    nameOptions: generateNameOptions(rocks, rock),
  };
}

// ============================================
// COMPROBACIÓN DE RESPUESTAS
// ============================================

/**
 * Comprueba las cinco respuestas del jugador.
 */
export function checkAnswers(
  question: RockQuestion,
  answers: Answers
): RoundResult {
  const rock = question.rock;

  // Comprobar nombre
  const nameCorrect =
    question.nameOptions[answers.name ?? -1]?.id === rock.id;

  // Comprobar origen
  const originCorrect =
    normalizeValue(answers.origin) ===
    normalizeValue(rock.origin);

  // Comprobar tipo
  const kindCorrect =
    normalizeValue(answers.kind) ===
    normalizeValue(rock.kind);

  // Comprobar textura
  const texturesCorrect =
    normalizeValue(answers.textures) ===
    normalizeValue(rock.textures);

  // Comprobar composición
  const compositionsCorrect =
    normalizeValue(answers.compositions) ===
    normalizeValue(rock.compositions);

  const correctAnswers = [
    nameCorrect,
    originCorrect,
    kindCorrect,
    texturesCorrect,
    compositionsCorrect,
  ].filter(Boolean).length;

  return {
    name: nameCorrect,
    origin: originCorrect,
    kind: kindCorrect,
    textures: texturesCorrect,
    compositions: compositionsCorrect,

    correctAnswers,
    totalQuestions: 5,

    score: calculateScore(correctAnswers),
  };
}

// ============================================
// PUNTUACIÓN
// ============================================

/**
 * Calcula la puntuación de una ronda.
 * Cada respuesta correcta vale 100 puntos.
 */
export function calculateScore(
  correctAnswers: number
): number {
  return correctAnswers * POINTS_PER_ANSWER;
}

/**
 * Calcula el porcentaje de respuestas correctas.
 */
export function calculatePercentage(
  result: RoundResult
): number {
  if (result.totalQuestions === 0) {
    return 0;
  }

  return Math.round(
    (result.correctAnswers / result.totalQuestions) * 100
  );
}
