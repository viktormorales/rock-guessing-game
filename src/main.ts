
import {
  getRocks,
  type Rock
} from './api/rocks';

import {
  POINTS_PER_ANSWER,
  FIELD_OPTIONS,
  QUESTION_FIELDS,
  createQuestion,
  checkAnswers,
  calculatePercentage,
  normalizeValue,
  type RockQuestion,
  type Answers,
  type RoundResult,
  type QuestionField
} from './game';

import './style.css';

// ============================================
// CONFIGURACIÓN
// ============================================

const TOTAL_ROUNDS = 20;

const FIELD_LABELS: Record<QuestionField, string> = {
  origin: 'Origen',
  kind: 'Tipo',
  textures: 'Textura',
  compositions: 'Composición'
};

// ============================================
// ELEMENTOS Y ESTADO
// ============================================

function getApp(): HTMLDivElement {
  const element = document.querySelector<HTMLDivElement>('#app');

  if (!element) {
    throw new Error('No se encontró el elemento #app');
  }

  return element;
}

const app = getApp();

let rocks: Rock[] = [];
let currentQuestion: RockQuestion | null = null;

let currentRound = 0;
let totalScore = 0;
let roundScore = 0;

let answers: Answers = createEmptyAnswers();
let roundResult: RoundResult | null = null;

// ============================================
// UTILIDADES
// ============================================

function createEmptyAnswers(): Answers {
  return {
    name: null,
    origin: null,
    kind: null,
    textures: null,
    compositions: null
  };
}

function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };

    return entities[character];
  });
}

function getRockName(rock: Rock): string {
  return rock.title.rendered.replace(/<[^>]*>/g, '').trim();
}

function getRockImage(rock: Rock): string {
  return rock.image_url || '';
}

// ============================================
// INICIALIZACIÓN
// ============================================

async function initGame(): Promise<void> {
  renderLoading();

  try {
    rocks = await getRocks();

    if (rocks.length < 4) {
      throw new Error(
        'Se necesitan al menos cuatro rocas para jugar.'
      );
    }

    startGame();

  } catch (error) {
    console.error('Error al cargar las rocas:', error);

    renderError(
      error instanceof Error
        ? error.message
        : 'No se pudieron cargar las rocas.'
    );
  }
}

// ============================================
// PANTALLAS DE CARGA Y ERROR
// ============================================

function renderLoading(): void {
  app.innerHTML = `
    <div class="loading-screen">
      <div class="loading-content">
        <div class="loader"></div>
        <p>Cargando rocas...</p>
      </div>
    </div>
  `;
}

function renderError(message: string): void {
  app.innerHTML = `
    <div class="error-screen">
      <h2>¡Ups!</h2>
      <p>${escapeHTML(message)}</p>
      <button id="retry-game" class="btn-primary">
        Intentar nuevamente
      </button>
    </div>
  `;

  document
    .querySelector<HTMLButtonElement>('#retry-game')
    ?.addEventListener('click', initGame);
}

// ============================================
// CONTROL DEL JUEGO
// ============================================

function startGame(): void {
  currentRound = 1;
  totalScore = 0;

  nextRound();
}

function nextRound(): void {
  if (currentRound > TOTAL_ROUNDS) {
    finishGame();
    return;
  }

  try {
    currentQuestion = createQuestion(rocks);

    answers = createEmptyAnswers();
    roundResult = null;
    roundScore = 0;

    renderGame();

  } catch (error) {
    console.error('Error al crear pregunta:', error);

    renderError(
      error instanceof Error
        ? error.message
        : 'No se pudo crear la pregunta.'
    );
  }
}

// ============================================
// RENDERIZADO DEL JUEGO
// ============================================

function renderGame(): void {
  if (!currentQuestion) return;

  const rock = currentQuestion.rock;
  const image = getRockImage(rock);

  app.innerHTML = `
    <div class="game-container">

      <header class="game-header">
        <h1 class="game-title">¿Cuánto sabes de rocas?</h1>

        <div class="game-stats">
          <div class="stat">
            <span class="stat-label">Ronda</span>
            <strong>${currentRound}/${TOTAL_ROUNDS}</strong>
          </div>

          <div class="stat">
            <span class="stat-label">Puntaje</span>
            <strong>${totalScore}</strong>
          </div>
        </div>
      </header>

      <div class="progress-container">
        <div
          class="progress-bar"
          style="width: ${(currentRound / TOTAL_ROUNDS) * 100}%"
        ></div>
      </div>

      <section class="rock-card">
        <div class="rock-image-container">
          ${
            image
              ? `
                <img
                  src="${escapeHTML(image)}"
                  alt="Fotografía de una roca"
                  class="rock-image"
                >
              `
              : `
                <div class="image-placeholder">
                  Imagen no disponible
                </div>
              `
          }
        </div>
      </section>

      <section class="questions-container">

        <div class="question-section">
          <h3>¿Qué roca es?</h3>

          <div class="answer-options name-options">
            ${currentQuestion.nameOptions.map((option, index) => `
              <button
                type="button"
                class="answer-button"
                data-name-index="${index}"
              >
                ${escapeHTML(getRockName(option))}
              </button>
            `).join('')}
          </div>
        </div>

        ${renderSelectQuestion('origin', FIELD_LABELS.origin)}

        ${renderSelectQuestion('kind', FIELD_LABELS.kind)}

        ${renderSelectQuestion('textures', FIELD_LABELS.textures)}

        ${renderSelectQuestion(
          'compositions',
          FIELD_LABELS.compositions
        )}

      </section>

      <div class="submit-container">
        <button
          id="check-answers"
          class="btn-primary"
          disabled
        >
          Comprobar respuestas
        </button>
      </div>

      <div id="result-container"></div>

    </div>
  `;

  bindGameEvents();
}

// ============================================
// OPCIONES TIPO RADIO
// ============================================

function renderSelectQuestion(
  field: QuestionField,
  label: string
): string {
  const options = FIELD_OPTIONS[field];

  return `
    <div class="question-section">

      <h3>${label}</h3>

      <div
        class="radio-options"
        data-field="${field}"
      >
        ${options.map(option => `
          <button
            type="button"
            class="radio-option"
            data-field="${field}"
            data-value="${escapeHTML(option)}"
          >
            <span class="radio-circle"></span>
            <span>${escapeHTML(option)}</span>
          </button>
        `).join('')}
      </div>

    </div>
  `;
}

// ============================================
// EVENTOS
// ============================================

function bindGameEvents(): void {

  // Selección del nombre de la roca

  document
    .querySelectorAll<HTMLButtonElement>('.answer-button')
    .forEach(button => {

      button.addEventListener('click', () => {
        if (roundResult) return;

        const index = Number(button.dataset.nameIndex);

        answers.name = index;

        document
          .querySelectorAll('.answer-button')
          .forEach(option => {
            option.classList.remove('selected');
          });

        button.classList.add('selected');

        updateCheckButton();
      });

    });

  // Selección de las categorías geológicas

  document
    .querySelectorAll<HTMLButtonElement>('.radio-option')
    .forEach(button => {

      button.addEventListener('click', () => {
        if (roundResult) return;

        const field = button.dataset.field as QuestionField;
        const value = button.dataset.value;

        if (!value || !QUESTION_FIELDS.includes(field)) {
          return;
        }

        answers[field] = value;

        document
          .querySelectorAll<HTMLButtonElement>(
            `.radio-option[data-field="${field}"]`
          )
          .forEach(option => {
            option.classList.remove('selected');
          });

        button.classList.add('selected');

        updateCheckButton();
      });

    });

  // Comprobar respuestas

  document
    .querySelector<HTMLButtonElement>('#check-answers')
    ?.addEventListener('click', checkCurrentAnswers);
}

// ============================================
// VALIDACIÓN DE RESPUESTAS
// ============================================

function updateCheckButton(): void {
  const button = document.querySelector<HTMLButtonElement>(
    '#check-answers'
  );

  if (!button) return;

  const allAnswered =
    answers.name !== null &&
    QUESTION_FIELDS.every(field => answers[field] !== null);

  button.disabled = !allAnswered;
}

// ============================================
// COMPROBAR RESPUESTAS
// ============================================

function checkCurrentAnswers(): void {
  if (!currentQuestion || roundResult) return;

  const allAnswered =
    answers.name !== null &&
    QUESTION_FIELDS.every(field => answers[field] !== null);

  if (!allAnswered) return;

  roundResult = checkAnswers(currentQuestion, answers);

  roundScore = roundResult.score;
  totalScore += roundScore;

  showResults();
}

// ============================================
// MOSTRAR RESULTADOS
// ============================================

function showResults(): void {
  if (!currentQuestion || !roundResult) return;

  const rock = currentQuestion.rock;

  // Marcar opciones de nombre

  document
    .querySelectorAll<HTMLButtonElement>('.answer-button')
    .forEach(button => {

      button.disabled = true;

      const index = Number(button.dataset.nameIndex);

      const option = currentQuestion!.nameOptions[index];

      if (option.id === rock.id) {
        button.classList.add('correct');
      } else if (answers.name === index) {
        button.classList.add('incorrect');
      }

    });

  // Marcar opciones de las categorías geológicas

  QUESTION_FIELDS.forEach(field => {

    const correctValue = String(rock[field] ?? '');

    document
      .querySelectorAll<HTMLButtonElement>(
        `.radio-option[data-field="${field}"]`
      )
      .forEach(button => {

        button.disabled = true;

        const value = button.dataset.value ?? '';

        if (
          normalizeValue(value) ===
          normalizeValue(correctValue)
        ) {
          button.classList.add('correct');

        } else if (answers[field] === value) {
          button.classList.add('incorrect');
        }

      });

  });

  // Deshabilitar botón de comprobación

  const checkButton = document.querySelector<HTMLButtonElement>(
    '#check-answers'
  );

  if (checkButton) {
    checkButton.disabled = true;
  }

  // Construir resultados

  const resultItems = [
    {
      label: 'Nombre',
      correct: roundResult.name,
      answer: getRockName(rock)
    },
    {
      label: 'Origen',
      correct: roundResult.origin,
      answer: String(rock.origin ?? '')
    },
    {
      label: 'Tipo',
      correct: roundResult.kind,
      answer: String(rock.kind ?? '')
    },
    {
      label: 'Textura',
      correct: roundResult.textures,
      answer: String(rock.textures ?? '')
    },
    {
      label: 'Composición',
      correct: roundResult.compositions,
      answer: String(rock.compositions ?? '')
    }
  ];

  const correctAnswers = roundResult.correctAnswers;
  const percentage = calculatePercentage(roundResult);

  const resultContainer = document.querySelector<HTMLDivElement>(
    '#result-container'
  );

  if (!resultContainer) return;

  resultContainer.innerHTML = `
    <div class="results-card">

      <div class="results-header">
        <h2>Resultado de la ronda</h2>
      </div>

      <div class="round-score">
        <strong>+${roundScore}</strong>
        <span>puntos</span>
      </div>

      <div class="result-percentage">
        ${correctAnswers} de 5 respuestas correctas (${percentage}%)
      </div>

      <div class="results-list">

        ${resultItems.map(item => `
          <div class="result-item ${
            item.correct ? 'is-correct' : 'is-incorrect'
          }">

            <span class="result-icon">
              ${item.correct ? '✓' : '✕'}
            </span>

            <div class="result-detail">
              <strong>${item.label}</strong>
              <span>${escapeHTML(item.answer)}</span>
            </div>

            <span class="result-points">
              ${item.correct ? `+${POINTS_PER_ANSWER}` : '0'}
            </span>

          </div>
        `).join('')}

      </div>

      <div class="rock-description">
        <h3>${escapeHTML(getRockName(rock))}</h3>

        <div class="description-content">
          ${rock.content?.rendered ?? ''}
        </div>
      </div>

      <div class="results-footer">
        <button id="next-round" class="btn-primary">
          ${
            currentRound < TOTAL_ROUNDS
              ? 'Siguiente roca'
              : 'Ver resultado final'
          }
        </button>
      </div>

    </div>
  `;

  document
    .querySelector<HTMLButtonElement>('#next-round')
    ?.addEventListener('click', () => {
      currentRound++;
      nextRound();
    });
}

// ============================================
// RESULTADO FINAL
// ============================================

function finishGame(): void {
  const maximumScore =
    TOTAL_ROUNDS * 5 * POINTS_PER_ANSWER;

  const percentage = Math.round(
    (totalScore / maximumScore) * 100
  );

  app.innerHTML = `
    <div class="final-screen">

      <div class="final-card">

        <h1>¡Juego terminado!</h1>

        <p>Has completado las ${TOTAL_ROUNDS} rondas.</p>

        <div class="final-score">
          ${totalScore}
          <span>puntos</span>
        </div>

        <div class="final-percentage">
          ${percentage}% de respuestas correctas
        </div>

        <p>
          Puntaje máximo posible: ${maximumScore} puntos.
        </p>

        <button id="restart-game" class="btn-primary">
          Volver a jugar
        </button>

      </div>

    </div>
  `;

  document
    .querySelector<HTMLButtonElement>('#restart-game')
    ?.addEventListener('click', startGame);
}

// ============================================
// INICIAR APLICACIÓN
// ============================================

initGame();
