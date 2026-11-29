export const OTP_CODE_LENGTH = 6

// Mantém apenas os dígitos do código e limita o tamanho permitido.
export function normalizarCodigoOtp(value) {
  return String(value ?? '').replace(/\D/g, '').slice(0, OTP_CODE_LENGTH)
}

// Verifica se o código contém exatamente a quantidade exigida de dígitos.
export function codigoOtpValido(value) {
  return String(value ?? '').replace(/\D/g, '').length === OTP_CODE_LENGTH
}
