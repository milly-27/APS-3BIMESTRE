import { escolherPalavra } from './palavras.js'

export const MAX_ERRORS = 10

export const DIFFICULTY_RANGES = Object.freeze({
  easy: Object.freeze({ min: 3, max: 5 }),
  medium: Object.freeze({ min: 6, max: 8 }),
  hard: Object.freeze({ min: 9, max: 12 }),
  expert: Object.freeze({ min: 14, max: Infinity }),
})

// Remove diacríticos e normaliza a palavra em letras maiúsculas.
export function normalizarPalavra(word) {
  if (typeof word !== 'string' || word.trim().length === 0) {
    throw new TypeError('A palavra precisa ser um texto não vazio.')
  }

  return word
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleUpperCase('pt-BR')
}

// Determina o nível correspondente ao comprimento de uma palavra válida.
export function obterDificuldadeDaPalavra(word) {
  const normalized = normalizarPalavra(word)

  if (!/^[A-Z]+$/.test(normalized)) {
    throw new TypeError('A palavra deve conter apenas letras, sem espaços.')
  }

  const length = normalized.length

  return Object.entries(DIFFICULTY_RANGES).find(([, range]) => (
    length >= range.min && length <= range.max
  ))?.[0] ?? null
}

// Cria o estado inicial de uma rodada após validar a palavra e o limite de erros.
export function criarRodada(word, maxErrors = MAX_ERRORS) {
  const normalizedWord = normalizarPalavra(word)

  if (!/^[A-Z]+$/.test(normalizedWord)) {
    throw new TypeError('A palavra deve conter apenas letras, sem espaços.')
  }

  if (!Number.isInteger(maxErrors) || maxErrors < 1 || maxErrors > MAX_ERRORS) {
    throw new RangeError(`O limite de erros deve estar entre 1 e ${MAX_ERRORS}.`)
  }

  return {
    word: word.trim().toLocaleUpperCase('pt-BR'),
    correctGuesses: [],
    incorrectGuesses: [],
    maxErrors,
    status: 'in_progress',
  }
}

// Atualiza a rodada de acordo com o palpite e determina seu status.
export function registrarPalpite(round, input) {
  const letter = normalizarPalavra(input.trim())

  if (!/^[A-Z]$/.test(letter)) {
    throw new TypeError('Informe apenas uma letra.')
  }

  if (round.status !== 'in_progress') {
    return round
  }

  if (round.correctGuesses.includes(letter) || round.incorrectGuesses.includes(letter)) {
    return round
  }

  const normalizedWord = normalizarPalavra(round.word)

  if (normalizedWord.includes(letter)) {
    const correctGuesses = [...round.correctGuesses, letter]
    const allLettersFound = [...new Set(normalizedWord)].every((wordLetter) => (
      correctGuesses.includes(wordLetter)
    ))

    return {
      ...round,
      correctGuesses,
      status: allLettersFound ? 'won' : 'in_progress',
    }
  }

  const incorrectGuesses = [...round.incorrectGuesses, letter]

  return {
    ...round,
    incorrectGuesses,
    status: incorrectGuesses.length >= round.maxErrors ? 'lost' : 'in_progress',
  }
}

// Escolhe uma palavra do nível e cria uma rodada individual.
export function criarRodadaSolo(difficulty, random = Math.random) {
  if (!Object.hasOwn(DIFFICULTY_RANGES, difficulty)) {
    throw new RangeError(`Nível de dificuldade inválido: ${difficulty}`)
  }

  return criarRodada(escolherPalavra(difficulty, random), MAX_ERRORS)
}

// Compara resultados pelo tempo e usa erros como critério de desempate.
export function compararResultados(first, second) {
  for (const result of [first, second]) {
    if (
      !Number.isFinite(result?.elapsedSeconds)
      || result.elapsedSeconds < 0
      || !Number.isInteger(result?.errors)
      || result.errors < 0
      || result.errors > MAX_ERRORS
    ) {
      throw new TypeError('O resultado precisa ter tempo e número de erros válidos.')
    }
  }

  return first.elapsedSeconds - second.elapsedSeconds || first.errors - second.errors
}
