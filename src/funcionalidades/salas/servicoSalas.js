import { obterClienteSupabase, isSupabaseConfigured } from '../../biblioteca/clienteSupabase.js'

const DIFFICULTIES = new Set(['easy', 'medium', 'hard', 'expert'])
const INVITE_CODE_PATTERN = /^[A-F0-9]{6}$/
const DISPLAY_NAME_MAX_LENGTH = 32

// Verifica a configuração do Supabase e retorna o cliente compartilhado.
function obterCliente() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase não configurado. Copie .env.example para .env, preencha as variáveis e reinicie o servidor.',
    )
  }

  return obterClienteSupabase()
}

// Valida o nome de exibição e retorna sua versão sem espaços externos.
function validarNomeExibicao(displayName) {
  if (
    typeof displayName !== 'string'
    || displayName.trim().length < 1
    || displayName.trim().length > DISPLAY_NAME_MAX_LENGTH
  ) {
    throw new TypeError(`O nome deve ter de 1 a ${DISPLAY_NAME_MAX_LENGTH} caracteres.`)
  }

  return displayName.trim()
}

// Obtém uma sessão existente ou cria uma sessão anônima de jogador.
async function garantirSessaoJogador(client) {
  const { data: sessionData, error: sessionError } = await client.auth.getSession()

  if (sessionError) {
    throw sessionError
  }

  if (sessionData.session) {
    return sessionData.session
  }

  const { data, error } = await client.auth.signInAnonymously()

  if (error) {
    throw new Error(
      `Não foi possível iniciar como convidado. Verifique se a autenticação anônima está ativada no Supabase. ${error.message}`,
      { cause: error },
    )
  }

  if (!data.session) {
    throw new Error('O Supabase não retornou uma sessão de jogador.')
  }

  return data.session
}

// Prepara a sessão e chama a operação remota de criação ou entrada na sala.
async function chamarFuncaoDaSala(functionName, parameters) {
  const client = obterCliente()
  await garantirSessaoJogador(client)

  const { data, error } = await client.rpc(functionName, parameters)

  if (error) {
    throw new Error(`Não foi possível ${functionName === 'create_room' ? 'criar' : 'entrar em'} a sala: ${error.message}`, {
      cause: error,
    })
  }

  const room = Array.isArray(data) ? data[0] : data

  if (!room?.room_id || !room.invite_code) {
    throw new Error('O Supabase não retornou os dados necessários da sala.')
  }

  return room
}

// Obtém o identificador do jogador da sessão atual.
export async function obterIdJogadorAtual() {
  const client = obterCliente()
  const session = await garantirSessaoJogador(client)
  return session.user?.id ?? null
}

// Valida os dados e solicita a criação de uma sala.
export async function criarSala({ difficulty, displayName }) {
  if (!DIFFICULTIES.has(difficulty)) {
    throw new TypeError('Selecione um nível de dificuldade válido.')
  }

  return chamarFuncaoDaSala('create_room', {
    p_difficulty: difficulty,
    p_display_name: validarNomeExibicao(displayName),
  })
}

// Normaliza o código de convite e solicita a entrada na sala.
export async function entrarNaSala({ inviteCode, displayName }) {
  const normalizedCode = typeof inviteCode === 'string'
    ? inviteCode.trim().toUpperCase()
    : ''

  if (!INVITE_CODE_PATTERN.test(normalizedCode)) {
    throw new TypeError('O código da sala deve ter 6 caracteres hexadecimais (0–9 e A–F).')
  }

  return chamarFuncaoDaSala('join_room', {
    p_invite_code: normalizedCode,
    p_display_name: validarNomeExibicao(displayName),
  })
}

// Valida a sala e solicita ao anfitrião uma nova partida.
export async function repetirPartidaSala(roomId, difficulty) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador da sala inválido.')
  }

  if (!['easy', 'medium', 'hard', 'expert'].includes(difficulty)) {
    throw new TypeError('Selecione um nível de dificuldade válido.')
  }

  const client = obterCliente()
  await garantirSessaoJogador(client)
  const { data, error } = await client.rpc('replay_room', {
    p_room_id: roomId,
    p_difficulty: difficulty,
  })

  if (error) {
    throw new Error(`Não foi possível iniciar outra partida: ${error.message}`, { cause: error })
  }

  const result = Array.isArray(data) ? data[0] : data
  if (!result?.room_id || result.status !== 'in_progress') {
    throw new Error('O Supabase não confirmou o reinício da partida.')
  }

  return result
}

// Valida a sala e solicita o início da partida.
export async function iniciarPartidaSala(roomId) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador de sala inválido.')
  }

  const client = obterCliente()
  await garantirSessaoJogador(client)

  const { data, error } = await client.rpc('start_room', { p_room_id: roomId })

  if (error) {
    throw new Error(`Não foi possível iniciar a partida: ${error.message}`, { cause: error })
  }

  const result = Array.isArray(data) ? data[0] : data
  if (!result?.room_id || result.status !== 'in_progress') {
    throw new Error('O Supabase não confirmou o início da partida.')
  }

  return result
}

// Prepara a sessão e chama uma operação remota da rodada.
async function chamarFuncaoDaRodada(functionName, parameters, failureMessage) {
  const client = obterCliente()
  await garantirSessaoJogador(client)
  const { data, error } = await client.rpc(functionName, parameters)

  if (error) {
    throw new Error(`${failureMessage}: ${error.message}`, { cause: error })
  }

  const round = Array.isArray(data) ? data[0] : data
  if (!round?.room_id || !round.status) {
    throw new Error('O Supabase não retornou o estado da rodada.')
  }

  return round
}

// Valida o identificador e carrega o estado atual da rodada.
export async function obterEstadoRodada(roomId) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador de sala inválido.')
  }

  return chamarFuncaoDaRodada(
    'get_round_state',
    { p_room_id: roomId },
    'Não foi possível carregar a rodada',
  )
}

// Valida a letra e envia o palpite para a rodada da sala.
export async function enviarPalpiteSala(roomId, letter) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador de sala inválido.')
  }

  const normalizedLetter = typeof letter === 'string'
    ? letter.trim().toLocaleUpperCase('pt-BR')
    : ''

  if (!/^[A-Z]$/.test(normalizedLetter.normalize('NFD').replace(/\p{Diacritic}/gu, ''))) {
    throw new TypeError('Informe apenas uma letra.')
  }

  return chamarFuncaoDaRodada(
    'submit_room_guess',
    { p_room_id: roomId, p_letter: normalizedLetter },
    'Não foi possível registrar o palpite',
  )
}

// Carrega os dados da sala e a lista de participantes.
export async function obterRetratoSala(roomId) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador de sala inválido.')
  }

  const client = obterCliente()
  await garantirSessaoJogador(client)

  const [roomResult, playersResult] = await Promise.all([
    client
      .from('rooms')
      .select('id, invite_code, host_id, difficulty, status, created_at')
      .eq('id', roomId)
      .single(),
    client
      .from('room_players')
      .select('user_id, display_name, joined_at')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true }),
  ])

  if (roomResult.error) {
    throw new Error(`Não foi possível carregar a sala: ${roomResult.error.message}`, {
      cause: roomResult.error,
    })
  }

  if (playersResult.error) {
    throw new Error(`Não foi possível carregar os participantes: ${playersResult.error.message}`, {
      cause: playersResult.error,
    })
  }

  return { room: roomResult.data, players: playersResult.data }
}

// Consulta se o jogador atual é o anfitrião da sala.
export async function ehAnfitriaoDaSala(roomId) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador da sala inválido.')
  }

  const client = obterCliente()
  await garantirSessaoJogador(client)
  const { data, error } = await client.rpc('is_room_host', { p_room_id: roomId })

  if (error) {
    throw new Error(`Não foi possível confirmar o anfitrião: ${error.message}`, { cause: error })
  }

  return data === true
}

// Carrega e ordena os resultados da sala por status e desempenho.
export async function obterResultadosSala(roomId) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador da sala inválido.')
  }

  const client = obterCliente()
  await garantirSessaoJogador(client)

  const { data, error } = await client.rpc('get_room_results', { p_room_id: roomId })

  if (error) {
    throw new Error(`Não foi possível carregar o placar da sala: ${error.message}`, { cause: error })
  }

  return (data ?? [])
    .map((entry) => ({
      ...entry,
      elapsed_seconds: Number(entry.elapsed_seconds) || 0,
      status: entry.status === 'won' ? 'won' : entry.status === 'lost' ? 'lost' : 'in_progress',
    }))
    .sort((first, second) => {
      if (first.status === 'won' && second.status !== 'won') return -1
      if (first.status !== 'won' && second.status === 'won') return 1
      if (first.status === 'lost' && second.status !== 'lost') return 1
      if (first.status !== 'lost' && second.status === 'lost') return -1
      return first.elapsed_seconds - second.elapsed_seconds || first.errors - second.errors
    })
}

// Assina alterações da sala e fornece uma função para encerrar a assinatura.
export function inscreverNaSala(roomId, {
  aoAlterarSala,
  aoAlterarParticipantes,
  aoAlterarRodada,
  aoOcorrerErro,
}) {
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(roomId)) {
    throw new TypeError('Identificador de sala inválido.')
  }

  for (const [name, callback] of Object.entries({
    aoAlterarSala,
    aoAlterarParticipantes,
    aoAlterarRodada,
    aoOcorrerErro,
  })) {
    if (typeof callback !== 'function') {
      throw new TypeError(`A assinatura da sala exige a função ${name}.`)
    }
  }

  const channel = obterCliente()
    .channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
      aoAlterarSala,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'room_players', filter: `room_id=eq.${roomId}` },
      aoAlterarParticipantes,
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'room_round_players',
        filter: `room_id=eq.${roomId}`,
      },
      aoAlterarRodada,
    )
    .subscribe((status, error) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        aoOcorrerErro(error ?? new Error(`A conexão em tempo real da sala falhou: ${status}.`))
      }
    })

  return () => obterCliente().removeChannel(channel)
}
