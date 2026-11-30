import { useEffect, useRef, useState } from 'react'
import { PalcoDaForca } from './componentes/Forca.jsx'
import { useTecladoDeLetras } from './ganchos/useTecladoDeLetras.js'
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom'
import {
  loginSchema,
  signUpSchema,
  ProvedorAutenticacao,
  useAutenticacao,
} from '../funcionalidades/autenticacao/ContextoAutenticacao.jsx'
import {
  criarSala,
  ehAnfitriaoDaSala,
  obterEstadoRodada,
  obterRetratoSala,
  entrarNaSala,
  inscreverNaSala,
  iniciarPartidaSala,
  enviarPalpiteSala,
} from '../funcionalidades/salas/servicoSalas.js'
import {
  obterClassificacao,
  salvarMelhorResultado,
  salvarResultadoSala,
} from '../funcionalidades/classificacao/servicoClassificacao.js'
import {
  criarRodadaSolo,
  registrarPalpite,
  MAX_ERRORS,
  normalizarPalavra,
} from '../funcionalidades/jogo/regrasJogo.js'
import {
  tocarSomInicioPartida,
  tocarSomPalpite,
  tocarSomFimRodada,
  tocarEfeitoSonoro,
  iniciarMusicaDeFundo,
  pararMusicaDeFundo,
} from '../funcionalidades/configuracoes/som.js'
import PaginaResultadoSala from './paginas/PaginaResultadoSala.jsx'
import DecoracaoCenario from './DecoracaoCenario.jsx'
import './Aplicacao.css'

const settingsStorageKey = 'forca-settings'
const defaultSettings = {
  soundEffects: true,
  backgroundMusic: true,
  theme: 'purple',
}
const themeOptions = [
  { value: 'purple', label: 'Cristais', color: 'radial-gradient(circle at 30% 70%, #b685ff, transparent 55%), radial-gradient(circle at 75% 30%, #f29bc6, transparent 50%), #12301f' },
  { value: 'light', label: 'Clareira', color: 'radial-gradient(circle at 50% 0%, #ffe082, transparent 60%), linear-gradient(180deg, #4d9a55, #1f5a2e)' },
  { value: 'ember', label: 'Lanternas', color: 'radial-gradient(circle at 50% 75%, #ff9a3c, transparent 60%), #3a2412' },
  { value: 'moon', label: 'Luar', color: 'radial-gradient(circle at 70% 25%, #dbe6ff, transparent 22%), linear-gradient(180deg, #1c2e55, #0a1226)' },
]

const difficulties = [
  { value: 'easy', label: 'Fácil', detail: '3 a 5 letras' },
  { value: 'medium', label: 'Médio', detail: '6 a 8 letras' },
  { value: 'hard', label: 'Difícil', detail: '9 a 12 letras' },
  { value: 'expert', label: 'Expert', detail: '14 letras ou mais' },
]

// Desenha o símbolo associado ao nível de dificuldade escolhido.
function IconeDificuldade({ value }) {
  return (
    <svg className="diff-icon" viewBox="0 0 48 48" aria-hidden="true">
      {value === 'easy' && (
        <g>
          <path d="M8 38C8 16 22 8 40 8c0 22-10 32-30 32Z" fill="#6fae45" stroke="#1d3a17" strokeWidth="2" />
          <path d="M10 38C18 28 26 20 36 12" fill="none" stroke="#1d3a17" strokeWidth="2" />
        </g>
      )}
      {value === 'medium' && (
        <g>
          <rect x="19" y="24" width="10" height="16" rx="4" fill="#f0e2c0" />
          <path d="M5 28C5 8 43 8 43 28c0 3-8 4-19 4S5 31 5 28Z" fill="#c8405f" stroke="#4a1220" strokeWidth="2" />
          <circle cx="16" cy="19" r="3" fill="#fff6dd" /><circle cx="30" cy="15" r="2.5" fill="#fff6dd" /><circle cx="36" cy="23" r="2" fill="#fff6dd" />
        </g>
      )}
      {value === 'hard' && (
        <g>
          <path d="M24 4 36 18 28 44H20L12 18Z" fill="#a46cf0" stroke="#3b1f6e" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 4 36 18 28 44 24 20Z" fill="#ffffff44" />
        </g>
      )}
      {value === 'expert' && (
        <g>
          <path d="M24 3c3 9 14 13 14 26a14 14 0 0 1-28 0c0-6 3-9 6-12 0 5 3 7 5 7 1-9-1-14 3-21Z" fill="#ff8a3c" stroke="#5a1f0a" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 24c2 5 6 7 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 2Z" fill="#ffd37a" />
        </g>
      )}
    </svg>
  )
}

// Desenha a entrada iluminada da caverna na tela inicial.
function EntradaDaCaverna() {
  return (
    <div className="cave-mouth" aria-hidden="true">
      <svg viewBox="0 0 400 230">
        <defs>
          <radialGradient id="cave-glow" cx="50%" cy="90%" r="75%">
            <stop offset="0" stopColor="#ffd37a" />
            <stop offset=".4" stopColor="#ff9a3c" />
            <stop offset="1" stopColor="#2a1208" />
          </radialGradient>
        </defs>
        <path d="M10 230V120C10 40 90 6 200 6s190 34 190 114v110Z" fill="#5d4a3c" stroke="#1e110a" strokeWidth="5" />
        <path d="M30 120 52 96M350 100l20 22M120 30l14 18M270 26l-12 20M70 60l16 6M330 58l-18 6" stroke="#3b2d23" strokeWidth="4" strokeLinecap="round" />
        <path d="M44 230V126C44 66 108 36 200 36s156 30 156 90v104Z" fill="url(#cave-glow)" stroke="#1e110a" strokeWidth="4" />
        <g className="cave-fire">
          <path d="M200 230c-38-6-46-40-24-66 4 14 14 18 20 8 2-24 22-40 22-40 2 24 30 36 20 70-6 16-20 24-38 28Z" fill="#ffe7a0" opacity=".9" />
        </g>
        <path d="M14 124C14 44 92 10 200 10s186 34 186 114" fill="none" stroke="#3f7a35" strokeWidth="9" strokeDasharray="22 6" strokeLinecap="round" />
        {[[40, 84, '#f29bc6'], [78, 48, '#c9a2ff'], [150, 20, '#f29bc6'], [250, 18, '#c9a2ff'], [322, 50, '#f29bc6'], [362, 88, '#ffd978']].map(([x, y, c]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            {[0, 72, 144, 216, 288].map((a) => <ellipse cx="0" cy="-6" fill={c} key={a} rx="4" ry="6.5" transform={`rotate(${a})`} />)}
            <circle r="3" fill="#fff3b0" />
          </g>
        ))}
      </svg>
    </div>
  )
}

// Formata a duração em minutos e segundos para exibição.
function formatarTempoDecorrido(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

// Carrega e apresenta os melhores resultados agrupados por dificuldade.
function PaginaClassificacao() {
  const [entries, setEntries] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    obterClassificacao()
      .then((results) => {
        if (active) {
          setEntries(results)
          setError('')
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.message || 'Não foi possível carregar o ranking.')
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <section className="page-card ranking-page" aria-labelledby="ranking-title">
      <p className="eyebrow">Melhores resultados</p>
      <h1 id="ranking-title">Ranking</h1>
      <p className="page-description">
        Os 10 melhores recordes de cada dificuldade, ordenados pelo menor tempo e, em caso de empate, por menos erros.
      </p>
      {isLoading && <p className="page-description" aria-live="polite">Carregando ranking...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {!isLoading && !error && entries && difficulties.every(({ value }) => entries[value].length === 0) && (
        <p className="page-description">Ainda não há resultados registrados. Seja o primeiro!</p>
      )}
      {!isLoading && !error && entries && difficulties.some(({ value }) => entries[value].length > 0) && (
        <div className="ranking-groups">
          {difficulties.map(({ value, label }) => (
            <section className="ranking-group" key={value} aria-labelledby={`ranking-${value}`}>
              <h2 id={`ranking-${value}`}>{label}</h2>
              {entries[value].length === 0 ? (
                <p className="ranking-empty">Ainda sem recordes neste nível.</p>
              ) : (
                <ol className="ranking-list" aria-label={`Dez melhores resultados: ${label}`}>
                  {entries[value].map((entry, index) => (
                    <li className="ranking-row" key={`${entry.display_name}-${entry.updated_at}-${index}`}>
                      <span className="ranking-position">{String(index + 1).padStart(2, '0')}</span>
                      <strong>{entry.display_name}</strong>
                      <span className="ranking-score">
                        {formatarTempoDecorrido(entry.elapsed_seconds)}
                        {' · '}
                        {entry.errors} {entry.errors === 1 ? 'erro' : 'erros'}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          ))}
        </div>
      )}
    </section>
  )
}

// Escolhe um nome de exibição a partir dos dados da sessão.
function obterNomeExibicaoCadastrado(session) {
  const user = session?.user
  const fromMetadata = user?.user_metadata?.display_name
  const fromEmail = user?.email?.split('@')[0]
  return String(fromMetadata || fromEmail || 'Jogador').trim().slice(0, 32) || 'Jogador'
}

// Envia ao Supabase a vitória pendente (solo ou sala) assim que a pessoa estiver logada.
function useRegistroDePontuacao() {
  const { pendingScore, session, setPendingScore } = useAutenticacao()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const savingRef = useRef(null)
  const isRegisteredUser = Boolean(session?.user && !session.user.is_anonymous)
  const isGuest = Boolean(session?.user?.is_anonymous)
  const displayName = isGuest ? 'Jogador convidado' : obterNomeExibicaoCadastrado(session)

  useEffect(() => {
    if (!pendingScore || pendingScore.status !== 'won' || pendingScore.saved || !isRegisteredUser) {
      return
    }

    if (savingRef.current === pendingScore) {
      return
    }

    const score = pendingScore
    savingRef.current = score
    setIsSaving(true)
    setError('')

    const payload = {
      displayName,
      difficulty: score.difficulty,
      elapsedSeconds: score.elapsedSeconds,
      errors: score.errors,
    }
    const request = score.roomId
      ? salvarResultadoSala({ roomId: score.roomId, ...payload })
      : salvarMelhorResultado(payload)

    request
      .then((isNewRecord) => {
        setPendingScore((current) => (
          current === score ? { ...score, saved: true, isNewRecord } : current
        ))
      })
      .catch((requestError) => {
        console.error('Falha ao registrar resultado no ranking.', requestError)
        setError(requestError.message || 'Não foi possível registrar o resultado.')
      })
      .finally(() => setIsSaving(false))
  }, [attempt, displayName, isRegisteredUser, pendingScore, setPendingScore])

  // Libera uma nova tentativa de envio da pontuação ao ranking.
  function tentarNovamente() {
    savingRef.current = null
    setError('')
    setAttempt((current) => current + 1)
  }

  const notice = pendingScore?.saved
    ? pendingScore.isNewRecord
      ? 'Resultado registrado. Seu recorde foi atualizado!'
      : 'Resultado recebido. Seu recorde anterior continua valendo.'
    : ''

  return { error, isRegisteredUser, isSaving, notice, pendingScore, tentarNovamente }
}

// Apresenta o estado do registro e as opções de autenticação ou nova tentativa.
function EstadoDoRegistroClassificacao({ registration }) {
  const { error, isRegisteredUser, isSaving, notice, tentarNovamente } = registration

  if (!isRegisteredUser) {
    return (
      <span className="ranking-status">
        Quer entrar no ranking? <Link to="/login">Entre ou crie uma conta</Link>.
      </span>
    )
  }

  if (isSaving) {
    return <span className="ranking-status" aria-live="polite">Salvando no ranking…</span>
  }

  if (error) {
    return (
      <span className="ranking-status ranking-status-error" role="alert">
        {error}{' '}
        <button className="text-button" onClick={tentarNovamente} type="button">Tentar de novo</button>
      </span>
    )
  }

  if (notice) {
    return <span className="ranking-status ranking-status-ok" role="status">🏆 {notice}</span>
  }

  return null
}

// Apresenta o resultado da partida e o estado de seu registro no ranking.
function PaginaResultado() {
  const registration = useRegistroDePontuacao()
  const { error, isRegisteredUser, isSaving, notice, pendingScore, tentarNovamente } = registration

  return (
    <section className={`page-card result-card ${pendingScore?.status ?? ''}`} aria-labelledby="result-title">
      <p className="eyebrow">Resultado da partida</p>
      <h1 id="result-title">{pendingScore?.status === 'won' ? 'Você venceu!' : 'Fim da partida'}</h1>
      {!pendingScore && (
        <p className="page-description">Não há um resultado pendente para registrar.</p>
      )}
      {pendingScore && (
        <p className="page-description">
          Tempo: {formatarTempoDecorrido(pendingScore.elapsedSeconds)}
          {' · '}
          Erros: {pendingScore.errors}
          {' · '}
          {difficulties.find(({ value }) => value === pendingScore.difficulty)?.label ?? pendingScore.difficulty}
        </p>
      )}
      {pendingScore?.status === 'lost' && (
        <p className="page-description">Partidas perdidas não entram no ranking de recordes.</p>
      )}
      {pendingScore?.status === 'won' && !isRegisteredUser && (
        <div>
          <p className="page-description">Entre ou crie uma conta para registrar sua vitória no ranking.</p>
          <Link className="button button-primary" to="/login">Entrar para registrar</Link>
        </div>
      )}
      {isSaving && <p className="page-description" aria-live="polite">Registrando resultado...</p>}
      {notice && <p className="feature-notice" role="status">{notice}</p>}
      {error && (
        <div>
          <p className="form-error" role="alert">{error}</p>
          <button className="button button-secondary" onClick={tentarNovamente} type="button">Tentar de novo</button>
        </div>
      )}
      <div className="home-actions">
        <Link className="button button-primary" to="/ranking">Ver ranking</Link>
        <Link className="button button-secondary" to="/">Jogar de novo</Link>
      </div>
    </section>
  )
}

// Lê e valida as configurações salvas, usando os valores iniciais se necessário.
function carregarConfiguracoes() {
  const savedSettings = window.localStorage.getItem(settingsStorageKey)
  if (!savedSettings) {
    return defaultSettings
  }

  let parsedSettings
  try {
    parsedSettings = JSON.parse(savedSettings)
  } catch (error) {
    console.error('As configurações salvas não puderam ser lidas.', error)
    return defaultSettings
  }

  if (parsedSettings?.theme === 'dark') {
    parsedSettings = { ...parsedSettings, theme: 'purple' }
  }

  const isValidSettings = parsedSettings
    && typeof parsedSettings.soundEffects === 'boolean'
    && typeof parsedSettings.backgroundMusic === 'boolean'
    && themeOptions.some(({ value }) => value === parsedSettings.theme)

  if (!isValidSettings) {
    console.error('As configurações salvas têm um formato inválido.')
    return defaultSettings
  }

  return parsedSettings
}

// Exibe os controles de áudio e tema, como página ou janela modal.
function PaginaConfiguracoes({ settings, aoAlterarConfiguracao, isModal = false }) {
  const navigate = useNavigate()

  // Fecha a janela de configurações ou retorna a tela inicial.
  function fecharConfiguracoes() {
    navigate(isModal ? -1 : '/')
  }

  useEffect(() => {
    if (!isModal) {
      return undefined
    }

    // Trata uma tecla pressionada conforme a finalidade do componente.
    function tratarPressionamentoDeTecla(event) {
      if (event.key === 'Escape') {
        navigate(-1)
      }
    }

    window.addEventListener('keydown', tratarPressionamentoDeTecla)
    return () => window.removeEventListener('keydown', tratarPressionamentoDeTecla)
  }, [isModal, navigate])

  return (
    <div
      className={isModal ? 'settings-overlay' : 'settings-page'}
      onClick={isModal ? (event) => {
        if (event.target === event.currentTarget) {
          fecharConfiguracoes()
        }
      } : undefined}
    >
      <section
        aria-labelledby="settings-title"
        aria-modal={isModal || undefined}
        className="settings-panel"
        role={isModal ? 'dialog' : undefined}
      >
        <header className="settings-header">
          <div className="settings-heading">
            <span className="settings-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none">
                <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
                <path d="m19.4 15 .1.1a1.8 1.8 0 0 1-2.5 2.5l-.1-.1a1.8 1.8 0 0 0-3 .9v.2a1.8 1.8 0 0 1-3.6 0v-.2a1.8 1.8 0 0 0-3-.9l-.1.1a1.8 1.8 0 0 1-2.5-2.5l.1-.1a1.8 1.8 0 0 0-.9-3h-.2a1.8 1.8 0 0 1 0-3.6h.2a1.8 1.8 0 0 0 .9-3l-.1-.1a1.8 1.8 0 0 1 2.5-2.5l.1.1a1.8 1.8 0 0 0 3-.9v-.2a1.8 1.8 0 0 1 3.6 0v.2a1.8 1.8 0 0 0 3 .9l.1-.1a1.8 1.8 0 0 1 2.5 2.5l-.1.1a1.8 1.8 0 0 0 .9 3h.2a1.8 1.8 0 0 1 0 3.6h-.2a1.8 1.8 0 0 0-.9 3Z" />
              </svg>
            </span>
            <h1 id="settings-title">Configurações</h1>
          </div>
          <button
            aria-label="Fechar configurações"
            className="settings-close"
            onClick={fecharConfiguracoes}
            type="button"
          >
            ×
          </button>
        </header>

        <div className="settings-section">
          <h2>Som e música</h2>
          <label className="settings-toggle">
            <span>
              <span className="settings-control-icon" aria-hidden="true">◖))</span>
              <span>Efeitos sonoros</span>
            </span>
            <input
              aria-label="Efeitos sonoros"
              checked={settings.soundEffects}
              onChange={(event) => aoAlterarConfiguracao('soundEffects', event.target.checked)}
              role="switch"
              type="checkbox"
            />
            <span className="settings-switch" aria-hidden="true" />
          </label>
          <label className="settings-toggle">
            <span>
              <span className="settings-control-icon settings-music-icon" aria-hidden="true">♫</span>
              <span>Música de fundo</span>
            </span>
            <input
              aria-label="Música de fundo"
              checked={settings.backgroundMusic}
              onChange={(event) => aoAlterarConfiguracao('backgroundMusic', event.target.checked)}
              role="switch"
              type="checkbox"
            />
            <span className="settings-switch" aria-hidden="true" />
          </label>
        </div>

        <fieldset className="settings-section settings-themes">
          <legend>Tema visual</legend>
          {themeOptions.map(({ value, label, color }) => (
            <label className="settings-theme-option" key={value}>
              <input
                checked={settings.theme === value}
                name="visual-theme"
                onChange={() => aoAlterarConfiguracao('theme', value)}
                type="radio"
                value={value}
              />
              <span className="settings-theme-swatch" style={{ '--swatch-color': color }} />
              <span>{label}</span>
              {settings.theme === value && <span className="settings-theme-check" aria-hidden="true">✓</span>}
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  )
}

// Exibe um campo de autenticação acessível com sua mensagem de erro.
function CampoAutenticacao({
  id,
  name,
  label,
  type,
  value,
  onChange,
  error,
  autoComplete,
  inputMode,
  maxLength,
}) {
  return (
    <label className="form-field" htmlFor={id}>
      <span>{label}</span>
      <input
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete={autoComplete}
        id={id}
        inputMode={inputMode}
        maxLength={maxLength}
        name={name}
        onChange={onChange}
        required
        type={type}
        value={value}
      />
      {error && <span className="field-error" id={`${id}-error`}>{error}</span>}
    </label>
  )
}

// Valida os dados do formulário e autentica a pessoa usuária.
function PaginaEntrada() {
  const { entrarNaConta, pendingScore } = useAutenticacao()
  const navigate = useNavigate()
  const location = useLocation()
  const [values, setValues] = useState({ email: '', password: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Atualiza o campo editado e limpa os erros associados a ele.
  function atualizarCampo(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setFormError('')
  }

  // Valida os dados e conclui a operação solicitada pelo formulário.
  async function tratarEnvioFormulario(event) {
    event.preventDefault()
    setFormError('')

    const validation = loginSchema.safeParse(values)
    if (!validation.success) {
      setFieldErrors(Object.fromEntries(
        validation.error.issues.map(({ path, message }) => [path[0], message]),
      ))
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)
    try {
      await entrarNaConta(validation.data)
      navigate(pendingScore && !pendingScore.saved ? '/resultado' : location.state?.from?.pathname ?? '/conta', {
        replace: true,
      })
    } catch (error) {
      setFormError(error.message || 'Não foi possível entrar.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="page-card auth-page" aria-labelledby="login-title">
      <p className="eyebrow">Bem-vindo de volta</p>
      <h1 id="login-title">Entrar</h1>
      <p className="page-description">Entre na sua conta para guardar seus resultados.</p>
      {pendingScore && (
        <p className="feature-notice">
          Há uma pontuação desta partida pendente. Ela continua apenas na memória durante o login.
        </p>
      )}
      <form className="room-form auth-form" onSubmit={tratarEnvioFormulario} noValidate>
        <CampoAutenticacao
          autoComplete="email"
          error={fieldErrors.email}
          id="login-email"
          label="E-mail"
          name="email"
          onChange={atualizarCampo}
          type="email"
          value={values.email}
        />
        <CampoAutenticacao
          autoComplete="current-password"
          error={fieldErrors.password}
          id="login-password"
          label="Senha"
          name="password"
          onChange={atualizarCampo}
          type="password"
          value={values.password}
        />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <button className="button button-primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
      <p className="auth-switch">
        Ainda não tem conta? <Link to="/cadastro">Criar conta</Link>
      </p>
    </section>
  )
}

// Valida os dados e conduz a criação de uma nova conta.
function PaginaCadastro() {
  const { pendingScore, cadastrarConta } = useAutenticacao()
  const navigate = useNavigate()
  const [values, setValues] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Atualiza o campo editado e limpa os erros associados a ele.
  function atualizarCampo(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
    setFieldErrors((current) => ({ ...current, [name]: '' }))
    setFormError('')
    setNotice('')
  }

  // Valida os dados e conclui a operação solicitada pelo formulário.
  async function tratarEnvioFormulario(event) {
    event.preventDefault()

    const validation = signUpSchema.safeParse(values)
    if (!validation.success) {
      setFieldErrors(Object.fromEntries(
        validation.error.issues.map(({ path, message }) => [path[0], message]),
      ))
      return
    }

    setFieldErrors({})
    setIsSubmitting(true)
    setFormError('')
    setNotice('')

    try {
      const { displayName, email, password } = validation.data
      const data = await cadastrarConta({ displayName, email, password })

      if (data.session) {
        navigate(pendingScore && !pendingScore.saved ? '/resultado' : '/conta', { replace: true })
      } else {
        setNotice('Conta criada! Confirme seu e-mail pelo link que enviamos e depois faça login.')
      }
    } catch (error) {
      setFormError(error.message || 'Não foi possível criar a conta.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="page-card auth-page" aria-labelledby="signup-title">
      <p className="eyebrow">Participe do ranking</p>
      <h1 id="signup-title">Criar conta</h1>
      <p className="page-description">Seu e-mail é usado para autenticação, não será exibido no ranking.</p>
      {pendingScore && (
        <p className="feature-notice">
          Sua pontuação permanece apenas na memória até terminar o cadastro e o registro.
        </p>
      )}
      <form className="room-form auth-form" onSubmit={tratarEnvioFormulario} noValidate>
        <CampoAutenticacao
          autoComplete="nickname"
          error={fieldErrors.displayName}
          id="signup-name"
          label="Nome de exibição"
          name="displayName"
          onChange={atualizarCampo}
          type="text"
          value={values.displayName}
        />
        <CampoAutenticacao
          autoComplete="email"
          error={fieldErrors.email}
          id="signup-email"
          label="E-mail"
          name="email"
          onChange={atualizarCampo}
          type="email"
          value={values.email}
        />
        <CampoAutenticacao
          autoComplete="new-password"
          error={fieldErrors.password}
          id="signup-password"
          label="Senha (mínimo 8 caracteres)"
          name="password"
          onChange={atualizarCampo}
          type="password"
          value={values.password}
        />
        <CampoAutenticacao
          autoComplete="new-password"
          error={fieldErrors.confirmPassword}
          id="signup-confirm-password"
          label="Confirmar senha"
          name="confirmPassword"
          onChange={atualizarCampo}
          type="password"
          value={values.confirmPassword}
        />
        {formError && <p className="form-error" role="alert">{formError}</p>}
        {notice && <p className="feature-notice" role="status">{notice}</p>}
        <button className="button button-primary" disabled={isSubmitting} type="submit">
          {isSubmitting ? 'Criando conta...' : 'Criar conta'}
        </button>
      </form>
      <p className="auth-switch">
        Já tem conta? <Link to="/login">Entrar</Link>
      </p>
    </section>
  )
}

// Exibe os dados da conta e permite encerrar a sessão.
function PaginaConta() {
  const { session, sairDaConta } = useAutenticacao()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [isSigningOut, setIsSigningOut] = useState(false)
  const isGuest = Boolean(session?.user?.is_anonymous)
  const displayName = isGuest
    ? 'Jogador convidado'
    : (session?.user?.user_metadata?.display_name || 'Jogador')

  // Encerra a sessão e informa falhas ao sair da conta.
  async function tratarSaidaDaConta() {
    setError('')
    setIsSigningOut(true)
    try {
      await sairDaConta()
      navigate('/', { replace: true })
    } catch (signOutError) {
      setError(signOutError.message || 'Não foi possível sair da conta.')
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <section className="page-card" aria-labelledby="account-title">
      <p className="eyebrow">{isGuest ? 'Conta convidada' : 'Conta cadastrada'}</p>
      <h1 id="account-title">Olá, {displayName}</h1>
      <p className="page-description">{isGuest ? 'Você está jogando como convidado. Crie uma conta para participar do ranking individual.' : 'Você está conectado com uma conta cadastrada.'}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button
        className="button button-primary"
        disabled={isSigningOut}
        onClick={tratarSaidaDaConta}
        type="button"
      >
        {isSigningOut ? 'Saindo...' : 'Sair da conta'}
      </button>
    </section>
  )
}

// Exige uma sessão válida antes de exibir os dados da conta.
function RotaProtegidaDaConta() {
  const { isLoading, session, authError } = useAutenticacao()
  const location = useLocation()

  if (isLoading) {
    return <section className="page-card" aria-live="polite">Verificando sessão...</section>
  }

  if (!session) {
    return (
      <section className="page-card" aria-labelledby="auth-required-title">
        <p className="eyebrow">Conta necessária</p>
        <h1 id="auth-required-title">Entre para continuar</h1>
        <p className="page-description">
          {authError || 'Esta área está disponível para usuários autenticados.'}
        </p>
        <Link className="button button-primary" to="/login" state={{ from: location }}>
          Ir para o login
        </Link>
      </section>
    )
  }

  return <PaginaConta />
}

// Apresenta as opções para criar uma sala ou entrar em uma existente.
function PaginaSalas() {
  return (
    <section className="page-card room-selection" aria-labelledby="rooms-title">
      <p className="eyebrow">Jogue com seus amigos</p>
      <h1 id="rooms-title">Criar ou entrar em uma sala</h1>
      <p className="page-description">
        Crie uma sala online ou entre com um código de convite.
      </p>
      <div className="room-options">
        <Link className="room-option" to="/salas/criar">
          <span className="room-option-icon" aria-hidden="true">+</span>
          <span>
            <strong>Criar sala</strong>
            <span>Prepare uma sala e convide seus amigos.</span>
          </span>
          <span className="room-option-arrow" aria-hidden="true">→</span>
        </Link>
        <Link className="room-option" to="/salas/entrar">
          <span className="room-option-icon" aria-hidden="true">⌁</span>
          <span>
            <strong>Entrar em uma sala</strong>
            <span>Use o código compartilhado por outro jogador.</span>
          </span>
          <span className="room-option-arrow" aria-hidden="true">→</span>
        </Link>
      </div>
      <Link className="text-link" to="/">Voltar ao início</Link>
    </section>
  )
}

// Valida e envia os dados para criar ou acessar uma sala.
function PaginaConfiguracaoSala({ action }) {
  const isCreate = action === 'criar'
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState('')
  const [difficulty, setDifficulty] = useState('easy')
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Valida os dados e conclui a operação solicitada pelo formulário.
  async function tratarEnvioFormulario(event) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const room = isCreate
        ? await criarSala({ difficulty, displayName })
        : await entrarNaSala({ inviteCode, displayName })

      navigate(`/salas/${room.room_id}`, { state: { room } })
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível concluir a operação da sala.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="page-card" aria-labelledby="room-setup-title">
      <p className="eyebrow">Salas online</p>
      <h1 id="room-setup-title">{isCreate ? 'Criar sala' : 'Entrar em uma sala'}</h1>
      <p className="page-description">
        {isCreate
          ? 'Escolha o nível da rodada e um nome para aparecer aos outros participantes.'
          : 'Informe o código de convite e o nome que será exibido aos outros participantes.'}
      </p>
      <form className="room-form" onSubmit={tratarEnvioFormulario}>
        <label className="form-field" htmlFor="display-name">
          <span>Seu nome na sala</span>
          <input
            id="display-name"
            autoComplete="nickname"
            maxLength={32}
            minLength={1}
            onChange={(event) => setDisplayName(event.target.value)}
            placeholder="Ex.: Ana"
            required
            value={displayName}
          />
        </label>

        {isCreate ? (
          <fieldset className="difficulty-field">
            <legend>Nível de dificuldade</legend>
            <div className="difficulty-options">
              {difficulties.map((option) => (
                <label className="difficulty-option" key={option.value}>
                  <input
                    checked={difficulty === option.value}
                    name="difficulty"
                    onChange={() => setDifficulty(option.value)}
                    type="radio"
                    value={option.value}
                  />
                  <IconeDificuldade value={option.value} />
                  <span>
                    <strong>{option.label}</strong>
                    <span>{option.detail}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <label className="form-field" htmlFor="invite-code">
            <span>Código da sala</span>
            <input
              id="invite-code"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={6}
              minLength={6}
              onChange={(event) => setInviteCode(event.target.value.toUpperCase())}
              placeholder="Ex.: A1B2C3"
              required
              value={inviteCode}
            />
            <span className="field-hint">O código tem 6 caracteres, de 0 a 9 e de A a F.</span>
          </label>
        )}

        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary" disabled={isSubmitting} type="submit">
          {isSubmitting
            ? 'Conectando...'
            : isCreate ? 'Criar sala' : 'Entrar na sala'}
        </button>
      </form>
      <Link className="text-link" to="/salas">Voltar às opções de sala</Link>
    </section>
  )
}

// Exibe os participantes da sala e acompanha atualizações em tempo real.
function PaginaEsperaSala() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const [room, setRoom] = useState(null)
  const [players, setPlayers] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isStarting, setIsStarting] = useState(false)
  const [copyMessage, setCopyMessage] = useState('')
  const [isHost, setIsHost] = useState(false)

  useEffect(() => {
    let active = true

    // Atualiza os dados da sala e encaminha a partida quando ela começa.
    async function atualizarDadosDaSala() {
      try {
        const snapshot = await obterRetratoSala(roomId)
        const host = await ehAnfitriaoDaSala(roomId)

        if (active) {
          setRoom(snapshot.room)
          setPlayers(snapshot.players)
          setIsHost(host)

          setError('')
          if (snapshot.room.status === 'in_progress') {
            navigate(`/salas/${roomId}/jogo`, { replace: true })
          }
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || 'Não foi possível carregar a sala.')
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void atualizarDadosDaSala()

    let unsubscribe
    void Promise.resolve().then(() => {
      if (!active) {
        return
      }

      try {
        unsubscribe = inscreverNaSala(roomId, {
          aoAlterarSala: () => void atualizarDadosDaSala(),
          aoAlterarParticipantes: () => void atualizarDadosDaSala(),
          aoAlterarRodada: () => void atualizarDadosDaSala(),
          aoOcorrerErro: (subscriptionError) => {
            if (active) {
              setError(subscriptionError.message || 'A conexão em tempo real foi interrompida.')
            }
          },
        })
      } catch (subscriptionError) {
        if (active) {
          setError(subscriptionError.message || 'Não foi possível conectar à sala.')
          setIsLoading(false)
        }
      }
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [navigate, roomId])

  // Solicita ao serviço o início da partida da sala.
  async function tratarInicioDaPartida() {
    setError('')
    setIsStarting(true)

    try {
      await iniciarPartidaSala(roomId)
      navigate(`/salas/${roomId}/jogo`)
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível iniciar a partida.')
    } finally {
      setIsStarting(false)
    }
  }

  // Copia o código da sala e informa o resultado da operação.
  async function copiarCodigoConvite() {
    try {
      await navigator.clipboard.writeText(room.invite_code)
      setCopyMessage('Código copiado.')
    } catch (copyError) {
      setCopyMessage(`Não foi possível copiar o código: ${copyError.message}`)
    }
  }


  return (
    <section className="page-card room-waiting" aria-labelledby="room-waiting-title">
      <p className="eyebrow">Sala de espera</p>
      <h1 id="room-waiting-title">Aguardando jogadores</h1>
      {isLoading && <p className="page-description">Carregando os dados da sala...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      {room && (
        <>
          <p className="page-description">
            Compartilhe o código com seus amigos. A lista de participantes atualiza em tempo real.
          </p>
          <div className="invite-code-panel">
            <span>Código de convite</span>
            <strong>{room.invite_code}</strong>
            <button className="button button-secondary" onClick={copiarCodigoConvite} type="button">
              Copiar código
            </button>
            {copyMessage && <span className="field-hint" role="status">{copyMessage}</span>}
          </div>
          <div className="room-summary">
            <span>Dificuldade</span>
            <strong>{difficulties.find(({ value }) => value === room.difficulty)?.label ?? room.difficulty}</strong>
          </div>
          <div className="player-list">
            <h2>Participantes <span>({players.length})</span></h2>
            {players.map((player) => (
              <div className="player-row" key={player.user_id}>
                <span className="player-avatar" aria-hidden="true">
                  {player.display_name.slice(0, 1).toLocaleUpperCase('pt-BR')}
                </span>
                <span>{player.display_name}</span>
                {player.user_id === room.host_id && <span className="host-badge">Anfitrião</span>}
              </div>
            ))}
          </div>
          {room.status === 'waiting' && (
            <p className="field-hint">
              {isHost ? 'Você é o anfitrião desta sala.' : 'Você participa como convidado desta sala.'}
            </p>
          )}
          {room.status === 'waiting' && isHost && (
            <div className="start-room-actions">
              <p className="field-hint">
                {players.length < 2
                  ? 'Aguarde a entrada de pelo menos mais um jogador.'
                  : 'Todos os participantes jogarão ao mesmo tempo com a mesma palavra.'}
              </p>
              <button
                className="button button-primary"
                disabled={isStarting || players.length < 2}
                onClick={tratarInicioDaPartida}
                type="button"
              >
                {isStarting ? 'Iniciando...' : 'Iniciar partida'}
              </button>
            </div>
          )}
          {room.status === 'waiting' && !isHost && (
            <p className="feature-notice">Aguardando o anfitrião iniciar a partida.</p>
          )}
        </>
      )}
      {!room && !isLoading && !error && (
        <p className="page-description">A sala não está disponível.</p>
      )}
      <Link className="text-link" to="/salas">Sair da sala</Link>
    </section>
  )
}


// Sincroniza e apresenta a rodada multijogador, seus palpites e seu resultado.
function PaginaRodada({ soundEffectsEnabled }) {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { setPendingScore } = useAutenticacao()
  const [round, setRound] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    // Busca o estado atual da rodada e mantém a assinatura em tempo real.
    async function atualizarDadosDaRodada() {
      try {
        const nextRound = await obterEstadoRodada(roomId)
        if (active) {
          setRound(nextRound)
          setSeconds(nextRound.elapsed_seconds)
          setError('')
          if (nextRound.status === 'won' || nextRound.status === 'lost') {
            void obterRetratoSala(roomId).then((snapshot) => {
              if (snapshot.room.status === 'finished') {
                navigate(`/salas/${roomId}/resultado`, { replace: true })
              }
            }).catch(() => {})
          }
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message || 'Não foi possível carregar a rodada.')
        }
      } finally {
        if (active) {
          setIsLoading(false)
        }
      }
    }

    void atualizarDadosDaRodada()

    let unsubscribe
    void Promise.resolve().then(() => {
      if (!active) {
        return
      }

      try {
        unsubscribe = inscreverNaSala(roomId, {
          aoAlterarSala: () => void atualizarDadosDaRodada(),
          aoAlterarParticipantes: () => {},
          aoAlterarRodada: () => void atualizarDadosDaRodada(),
          aoOcorrerErro: (subscriptionError) => {
            if (active) {
              setError(subscriptionError.message || 'A conexão em tempo real foi interrompida.')
            }
          },
        })
      } catch (subscriptionError) {
        if (active) {
          setError(subscriptionError.message || 'Não foi possível conectar à rodada.')
          setIsLoading(false)
        }
      }
    })

    return () => {
      active = false
      unsubscribe?.()
    }
  }, [navigate, roomId])

  useEffect(() => {
    if (round?.status !== 'in_progress') {
      return undefined
    }

    const timerId = window.setInterval(() => {
      setSeconds((currentSeconds) => currentSeconds + 1)
    }, 1000)

    return () => window.clearInterval(timerId)
  }, [round?.status])

  // Valida e registra um palpite, atualizando a rodada e os efeitos sonoros.
  async function tratarPalpite(letter) {
    if (!round || round.status !== 'in_progress' || isSubmitting) {
      return
    }

    if (round.correct_letters?.includes(letter) || round.incorrect_letters?.includes(letter)) {
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const nextRound = await enviarPalpiteSala(roomId, letter)
      setRound(nextRound)
      setSeconds(nextRound.elapsed_seconds)
      if (soundEffectsEnabled) {
        if (nextRound.status !== round.status) {
          tocarSomFimRodada(nextRound.status)
        } else {
          tocarSomPalpite(nextRound.correct_letters.includes(letter))
        }
      }
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível registrar seu palpite.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const elapsedLabel = formatarTempoDecorrido(seconds)
  const guessedLetters = new Set([
    ...(round?.correct_letters ?? []),
    ...(round?.incorrect_letters ?? []),
  ])
  const isFinished = round?.status === 'won' || round?.status === 'lost'

  useTecladoDeLetras(round?.status === 'in_progress' && !isSubmitting, tratarPalpite)

  useEffect(() => {
    if (!isFinished) {
      return
    }

    setPendingScore((currentScore) => (
      currentScore?.roomId === roomId
        ? currentScore
        : {
            roomId,
            status: round.status,
            difficulty: round.difficulty,
            elapsedSeconds: round.elapsed_seconds,
            errors: round.errors,
          }
    ))
  }, [isFinished, roomId, round, setPendingScore])

  const registration = useRegistroDePontuacao()

  return (
    <section className={`page-card round-card${round ? ' is-playing' : ''}${isFinished ? ` finished-${round.status}` : ''}`} aria-labelledby="round-title">
      <p className="eyebrow">Partida em andamento</p>
      <h1 id="round-title">
        {round?.status === 'won' ? 'Você venceu!' : round?.status === 'lost' ? 'Você perdeu' : 'Descubra a palavra'}
      </h1>

      {isLoading && <p className="page-description">Carregando a rodada...</p>}
      {error && <p className="form-error" role="alert">{error}</p>}

      {round && (
        <>
          <PalcoDaForca errors={round.errors} maxErrors={round.max_errors} status={round.status} />

          <div className="round-game-panel">
            <div className="round-stats">
              <div><span>Tempo</span><strong>{elapsedLabel}</strong></div>
              <div><span>Erros</span><strong>{round.errors}/{round.max_errors}</strong></div>
              <div><span>Nível</span><strong>{difficulties.find(({ value }) => value === round.difficulty)?.label}</strong></div>
            </div>

            <div className="clue-board">
              <span>Palavra com <b>{(round.masked_word ?? '').length}</b> letras</span>
              {(round.incorrect_letters ?? []).length > 0 && (
                <span>Erradas: <b className="clue-wrong">{round.incorrect_letters.join(' ')}</b></span>
              )}
            </div>

            <div className="word-display" aria-label="Palavra oculta">
              {Array.from(round.masked_word ?? '').map((letter, index) => (
                <span className="word-letter" key={`${index}-${letter}`}>
                  {letter === '_' ? '' : letter}
                </span>
              ))}
            </div>

            {isFinished && (
              <div className={`round-result ${round.status}`} role="status">
                <strong>{round.status === 'won' ? '🎉 Parabéns!' : '💀 Fim da rodada'}</strong>
                <span>A palavra era <b>{round.revealed_word}</b>.</span>
                <span>Seu tempo: {elapsedLabel} · Erros: {round.errors}</span>
                {round.status === 'won' && <EstadoDoRegistroClassificacao registration={registration} />}
              </div>
            )}

            <div className="letter-keyboard" aria-label="Teclado de letras">
              {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').map((letter) => {
                const isGuessed = guessedLetters.has(letter)
                const isCorrect = round.correct_letters?.includes(letter)

                return (
                  <button
                    aria-label={`Letra ${letter}${isGuessed ? ' já utilizada' : ''}`}
                    className={`letter-key${isGuessed ? isCorrect ? ' correct' : ' incorrect' : ''}`}
                    disabled={isGuessed || round.status !== 'in_progress' || isSubmitting}
                    key={letter}
                    onClick={() => void tratarPalpite(letter)}
                    type="button"
                  >
                    {letter}
                  </button>
                )
              })}
            </div>

            {isFinished && (
              <div className="home-actions">
                <button
                  className="button button-primary"
                  onClick={() => navigate(`/salas/${roomId}/resultado`)}
                  type="button"
                >
                  Ver resultado
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  )
}

// Controla a partida individual, o cronômetro, os palpites e o resultado.
function PaginaJogoSolo({ soundEffectsEnabled }) {
  const modeLabel = 'solo'
  const heading = 'Jogar sozinho'
  const eyebrow = 'Modo solo'
  const { setPendingScore } = useAutenticacao()
  const registration = useRegistroDePontuacao()

  const [difficulty, setDifficulty] = useState('easy')
  const [round, setRound] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const startedAtRef = useRef(null)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Cria uma rodada individual e reinicia o estado relacionado à partida.
  function iniciarNovaPartida(nextDifficulty = difficulty) {
    startedAtRef.current = Date.now()
    setPendingScore(null)
    setRound(criarRodadaSolo(nextDifficulty))
    setSeconds(0)
    setError('')
    setIsSubmitting(false)
    if (soundEffectsEnabled) {
      tocarSomInicioPartida()
    }
  }

  // Descarta a rodada atual e prepara a seleção de outro nível.
  function alterarDificuldade() {
    setPendingScore(null)
    setRound(null)
    setSeconds(0)
  }

  const roundInProgress = round?.status === 'in_progress'

  useEffect(() => {
    if (!roundInProgress) {
      return undefined
    }

    const startedAt = startedAtRef.current ?? Date.now()
    const timerId = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000))
    }, 250)

    return () => window.clearInterval(timerId)
  }, [roundInProgress])

  // Valida e registra um palpite, atualizando a rodada e os efeitos sonoros.
  async function tratarPalpite(letter) {
    if (!round || round.status !== 'in_progress' || isSubmitting) {
      return
    }

    if (round.correctGuesses.includes(letter) || round.incorrectGuesses.includes(letter)) {
      return
    }

    setIsSubmitting(true)
    setError('')

    try {
      const nextRound = registrarPalpite(round, letter)
      setRound(nextRound)
      if (soundEffectsEnabled) {
        if (nextRound.status !== round.status) {
          tocarSomFimRodada(nextRound.status)
        } else {
          tocarSomPalpite(nextRound.correctGuesses.includes(letter))
        }
      }
    } catch (requestError) {
      setError(requestError.message || 'Não foi possível registrar seu palpite.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const elapsedLabel = formatarTempoDecorrido(seconds)
  const guessedLetters = new Set([
    ...(round?.correctGuesses ?? []),
    ...(round?.incorrectGuesses ?? []),
  ])
  const isFinished = round?.status === 'won' || round?.status === 'lost'
  const errorCount = round?.incorrectGuesses.length ?? 0

  useTecladoDeLetras(round?.status === 'in_progress' && !isSubmitting, tratarPalpite)

  // Guarda o resultado da partida: é isso que o ranking envia ao Supabase quando a pessoa está logada.
  useEffect(() => {
    if (!isFinished) {
      return
    }

    setPendingScore((currentScore) => (
      currentScore?.source === round
        ? currentScore
        : {
            source: round,
            status: round.status,
            difficulty,
            elapsedSeconds: seconds,
            errors: round.incorrectGuesses.length,
          }
    ))
  }, [difficulty, isFinished, round, seconds, setPendingScore])

  return (
    <section className={`page-card round-card${round ? ' is-playing' : ''}${isFinished ? ` finished-${round.status}` : ''}`} aria-labelledby={`${modeLabel}-title`}>
      <p className="eyebrow">{eyebrow}</p>
      <h1 id={`${modeLabel}-title`}>{heading}</h1>

      {!round && (
        <fieldset className="difficulty-field">
          <legend>Escolha o nível antes de iniciar a partida</legend>
          <div className="difficulty-options">
            {difficulties.map((option) => (
              <label className="difficulty-option" key={option.value}>
                <input
                  checked={difficulty === option.value}
                  name={`${modeLabel}-difficulty`}
                  onChange={() => setDifficulty(option.value)}
                  type="radio"
                  value={option.value}
                />
                <IconeDificuldade value={option.value} />
                <span>
                  <strong>{option.label}</strong>
                  <span>{option.detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}

      {!round && (
        <div className="home-actions" style={{ justifyContent: 'center' }}>
          <button
            className="button button-primary"
            onClick={() => iniciarNovaPartida(difficulty)}
            type="button"
          >
            Iniciar partida
          </button>
        </div>
      )}

      {round && (
        <>
          <PalcoDaForca errors={errorCount} maxErrors={MAX_ERRORS} status={round.status} />

          <div className="round-game-panel">
            <div className="round-stats">
              <div><span>Tempo</span><strong>{elapsedLabel}</strong></div>
              <div><span>Erros</span><strong>{errorCount}/{MAX_ERRORS}</strong></div>
              <div><span>Nível</span><strong>{difficulties.find(({ value }) => value === difficulty)?.label}</strong></div>
            </div>

            <div className="clue-board">
              <span>Palavra com <b>{round.word.length}</b> letras</span>
              {errorCount > 0 && (
                <span>Erradas: <b className="clue-wrong">{round.incorrectGuesses.join(' ')}</b></span>
              )}
            </div>

            <div className="word-display" aria-label="Palavra oculta">
              {Array.from(round.word ?? '').map((letter, index) => (
                <span className="word-letter" key={`${index}-${letter}`}>
                  {round.correctGuesses.includes(normalizarPalavra(letter)) || round.status === 'lost' ? letter : ''}
                </span>
              ))}
            </div>

            {isFinished && (
              <div className={`round-result ${round.status}`} role="status">
                <strong>{round.status === 'won' ? '🎉 Parabéns!' : '💀 Fim da rodada'}</strong>
                <span>A palavra era <b>{round.word}</b>.</span>
                <span>Seu tempo: {elapsedLabel} · Erros: {errorCount}</span>
                {round.status === 'won'
                  ? <EstadoDoRegistroClassificacao registration={registration} />
                  : <span className="ranking-status">Partidas perdidas não entram no ranking.</span>}
              </div>
            )}

            <div className="letter-keyboard" aria-label="Teclado de letras">
              {Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').map((letter) => {
                const isGuessed = guessedLetters.has(letter)
                const isCorrect = round.correctGuesses?.includes(letter)

                return (
                  <button
                    aria-label={`Letra ${letter}${isGuessed ? ' já utilizada' : ''}`}
                    className={`letter-key${isGuessed ? isCorrect ? ' correct' : ' incorrect' : ''}`}
                    disabled={isGuessed || round.status !== 'in_progress' || isSubmitting}
                    key={letter}
                    onClick={() => void tratarPalpite(letter)}
                    type="button"
                  >
                    {letter}
                  </button>
                )
              })}
            </div>

            <div className="home-actions">
              <button className="button button-primary" onClick={() => iniciarNovaPartida()} type="button">
                Nova partida
              </button>
              <button className="button button-secondary" onClick={alterarDificuldade} type="button">
                Trocar nível
              </button>
              <NavLink className="button button-secondary" to="/ranking">Ranking</NavLink>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

// Apresenta a entrada principal e os caminhos para os modos do jogo.
function PaginaInicial() {
  return (
    <section className="home-card" aria-labelledby="home-title">
      <div className="home-sign">
        <h1 id="home-title">Jogo da <span>Forca</span></h1>
        <p>Aventura das palavras</p>
      </div>
      <EntradaDaCaverna />
      <p className="page-description">
        Escolha como deseja jogar. Depois selecione o nível e comece a partida.
      </p>
      <div className="home-actions">
        <NavLink className="button button-primary" to="/solo">Jogar sozinho</NavLink>
        <NavLink className="button button-secondary" to="/salas">Jogar com amigos</NavLink>
        <NavLink className="button button-secondary" to="/ranking">Ver ranking</NavLink>
      </div>
    </section>
  )
}

// Apresenta uma orientação quando a rota solicitada não existe.
function PaginaNaoEncontrada() {
  return (
    <section className="page-card" aria-labelledby="not-found-title">
      <p className="eyebrow">Erro 404</p>
      <h1 id="not-found-title">Página não encontrada</h1>
      <p className="page-description">Confira o endereço ou volte para o menu inicial.</p>
      <NavLink className="button button-primary" to="/">Voltar ao início</NavLink>
    </section>
  )
}

// Monta navegação, rotas, cenário, configurações e controles globais.
function EstruturaAplicacao() {
  const { session } = useAutenticacao()
  const location = useLocation()
  const backgroundLocation = location.state?.backgroundLocation
  const scenePath = (backgroundLocation || location).pathname
  const scene = /^\/(solo|salas)/.test(scenePath) ? 'cave' : 'forest'
  const [settings, setSettings] = useState(carregarConfiguracoes)

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    window.localStorage.setItem(settingsStorageKey, JSON.stringify(settings))
  }, [settings])

  // Atualiza uma preferência e aplica imediatamente mudanças na música.
  function atualizarConfiguracao(name, value) {
    setSettings((currentSettings) => ({ ...currentSettings, [name]: value }))

    if (name === 'backgroundMusic') {
      if (value) {
        iniciarMusicaDeFundo()
      } else {
        pararMusicaDeFundo()
      }
    }
  }

  // Aciona efeitos de interface e inicia a música conforme as preferências.
  function tratarCliqueNaAplicacao(event) {
    if (!(event.target instanceof Element)) {
      return
    }

    const clickedControl = event.target.closest('a, input, label, button:not(.letter-key):not(.button)')
    if (settings.soundEffects && clickedControl) {
      tocarEfeitoSonoro()
    }
    if (settings.backgroundMusic) {
      iniciarMusicaDeFundo()
    }
  }

  const settingsPage = (
    <PaginaConfiguracoes settings={settings} aoAlterarConfiguracao={atualizarConfiguracao} />
  )

  return (
    <div className="app-shell" data-scene={scene} onClickCapture={tratarCliqueNaAplicacao}>
      <DecoracaoCenario />
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="Jogo da Forca — início">
          FORCA<span>.</span>
        </NavLink>
        <nav className="main-nav" aria-label="Navegação principal">
          <NavLink to="/">Jogar</NavLink>
          <NavLink to="/ranking">Ranking</NavLink>
          <NavLink to={session ? '/conta' : '/login'}>
            {session ? (session.user?.is_anonymous ? 'Convidado' : 'Minha conta') : 'Entrar'}
          </NavLink>
          <NavLink
            aria-label="Configurações"
            state={{ backgroundLocation: location }}
            to="/configuracoes"
          >
            Configurações
          </NavLink>
        </nav>
      </header>

      <main className="page-content">
        <Routes location={backgroundLocation || location}>
          <Route path="/" element={<PaginaInicial />} />
          <Route path="/solo" element={<PaginaJogoSolo soundEffectsEnabled={settings.soundEffects} />} />
          <Route path="/salas" element={<PaginaSalas />} />
          <Route path="/login" element={<PaginaEntrada />} />
          <Route path="/cadastro" element={<PaginaCadastro />} />
          <Route path="/resultado" element={<PaginaResultado />} />
          <Route path="/salas/:roomId/resultado" element={<PaginaResultadoSala />} />
          <Route path="/ranking" element={<PaginaClassificacao />} />
          <Route path="/conta" element={<RotaProtegidaDaConta />} />
          <Route path="/configuracoes" element={settingsPage} />
          <Route path="/salas/criar" element={<PaginaConfiguracaoSala action="criar" />} />
          <Route path="/salas/entrar" element={<PaginaConfiguracaoSala action="entrar" />} />
          <Route path="/salas/:roomId/jogo" element={<PaginaRodada soundEffectsEnabled={settings.soundEffects} />} />
          <Route path="/salas/:roomId" element={<PaginaEsperaSala />} />
          <Route path="*" element={<PaginaNaoEncontrada />} />
        </Routes>
        {backgroundLocation && (
          <Routes location={location}>
            <Route
              path="/configuracoes"
              element={<PaginaConfiguracoes settings={settings} aoAlterarConfiguracao={atualizarConfiguracao} isModal />}
            />
          </Routes>
        )}
      </main>
    </div>
  )
}

// Inicializa o roteamento e disponibiliza o contexto de autenticação.
function Aplicacao() {
  return (
    <BrowserRouter>
      <ProvedorAutenticacao>
        <EstruturaAplicacao />
      </ProvedorAutenticacao>
    </BrowserRouter>
  )
}

export default Aplicacao