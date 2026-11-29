import assert from 'node:assert/strict'
import test from 'node:test'
import {
  compararResultados,
  criarRodada,
  criarRodadaSolo,
  obterDificuldadeDaPalavra,
  registrarPalpite,
  MAX_ERRORS,
  normalizarPalavra,
} from './regrasJogo.js'
import {
  escolherPalavra,
  obterPalavrasPorDificuldade,
} from './palavras.js'

test('normalizes accented letters for comparison without changing display words', () => {
  assert.equal(normalizarPalavra('ação'), 'ACAO')

  const round = criarRodada('ação')
  const afterGuess = registrarPalpite(round, 'c')

  assert.equal(afterGuess.word, 'AÇÃO')
  assert.deepEqual(afterGuess.correctGuesses, ['C'])
  assert.equal(afterGuess.status, 'in_progress')
})

test('classifies word lengths using the agreed difficulty ranges', () => {
  assert.equal(obterDificuldadeDaPalavra('sol'), 'easy')
  assert.equal(obterDificuldadeDaPalavra('vento'), 'easy')
  assert.equal(obterDificuldadeDaPalavra('amigos'), 'medium')
  assert.equal(obterDificuldadeDaPalavra('computador'), 'hard')
  assert.equal(obterDificuldadeDaPalavra('extraordinário'), 'expert')
  assert.equal(obterDificuldadeDaPalavra('independência'), null)
})

test('all curated words match their difficulty and selection stays in range', () => {
  for (const [difficulty, words] of Object.entries({
    easy: obterPalavrasPorDificuldade('easy'),
    medium: obterPalavrasPorDificuldade('medium'),
    hard: obterPalavrasPorDificuldade('hard'),
    expert: obterPalavrasPorDificuldade('expert'),
  })) {
    assert.ok(words.length > 0)
    for (const word of words) {
      assert.equal(obterDificuldadeDaPalavra(word), difficulty)
    }

    assert.equal(escolherPalavra(difficulty, () => 0), words[0])
    assert.equal(escolherPalavra(difficulty, () => 0.999999), words.at(-1))
  }
})

test('creates a local solo game round from a chosen difficulty', () => {
  const round = criarRodadaSolo('easy', () => 0)

  assert.equal(round.word, 'SOL')
  assert.equal(round.status, 'in_progress')
  assert.deepEqual(round.correctGuesses, [])
  assert.deepEqual(round.incorrectGuesses, [])
  assert.equal(round.maxErrors, MAX_ERRORS)
})

test('repeated guesses do not count twice and correct guesses reveal every occurrence', () => {
  const firstGuess = registrarPalpite(criarRodada('gato'), 'a')

  assert.deepEqual(registrarPalpite(firstGuess, 'A'), firstGuess)
  assert.deepEqual(
    registrarPalpite(registrarPalpite(firstGuess, 'g'), 't').correctGuesses,
    ['A', 'G', 'T'],
  )
})

test('round is won when all distinct letters are guessed', () => {
  let round = criarRodada('casa')

  for (const letter of ['c', 'a', 's']) {
    round = registrarPalpite(round, letter)
  }

  assert.equal(round.status, 'won')
})

test('round is lost after the tenth incorrect guess', () => {
  let round = criarRodada('gato')

  for (const letter of 'bcdefhijkl') {
    round = registrarPalpite(round, letter)
  }

  assert.equal(MAX_ERRORS, 10)
  assert.equal(round.incorrectGuesses.length, MAX_ERRORS)
  assert.equal(round.status, 'lost')
})

test('finished rounds cannot be changed by later guesses', () => {
  const wonRound = ['g', 'a', 't', 'o'].reduce(
    (round, letter) => registrarPalpite(round, letter),
    criarRodada('gato'),
  )

  assert.equal(registrarPalpite(wonRound, 'z'), wonRound)
})

test('rejects invalid letters, words, error limits, and difficulty names', () => {
  assert.throws(() => criarRodada(''), TypeError)
  assert.throws(() => criarRodada('duas palavras'), TypeError)
  assert.throws(() => criarRodada('gato', 11), RangeError)
  assert.throws(() => registrarPalpite(criarRodada('gato'), 'ab'), TypeError)
  assert.throws(() => obterPalavrasPorDificuldade('unknown'), RangeError)
  assert.throws(() => escolherPalavra('easy', () => 1), RangeError)
})

test('compares results by time first and errors only as a tiebreaker', () => {
  assert.ok(compararResultados(
    { elapsedSeconds: 30, errors: 9 },
    { elapsedSeconds: 31, errors: 0 },
  ) < 0)
  assert.ok(compararResultados(
    { elapsedSeconds: 30, errors: 2 },
    { elapsedSeconds: 30, errors: 3 },
  ) < 0)
  assert.equal(compararResultados(
    { elapsedSeconds: 30, errors: 2 },
    { elapsedSeconds: 30, errors: 2 },
  ), 0)
  assert.throws(() => compararResultados(
    { elapsedSeconds: -1, errors: 0 },
    { elapsedSeconds: 10, errors: 0 },
  ), TypeError)
})
