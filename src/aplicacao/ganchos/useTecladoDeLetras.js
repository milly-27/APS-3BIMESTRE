import { useEffect, useRef } from 'react'

// Conecta as teclas alfabéticas ao palpite sem interferir em campos editáveis.
export function useTecladoDeLetras(enabled, aoInformarLetra) {
  const handlerRef = useRef(aoInformarLetra)

  useEffect(() => {
    handlerRef.current = aoInformarLetra
  })

  useEffect(() => {
    if (!enabled) {
      return undefined
    }

    // Trata uma tecla pressionada conforme a finalidade do componente.
    function tratarPressionamentoDeTecla(event) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
        return
      }

      if (event.target instanceof Element && event.target.closest('input, textarea, select')) {
        return
      }

      const letter = event.key.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase()
      if (/^[A-Z]$/.test(letter)) {
        handlerRef.current(letter)
      }
    }

    window.addEventListener('keydown', tratarPressionamentoDeTecla)
    return () => window.removeEventListener('keydown', tratarPressionamentoDeTecla)
  }, [enabled])
}
