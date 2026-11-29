import assert from 'node:assert/strict'
import test from 'node:test'
import { codigoOtpValido, normalizarCodigoOtp, OTP_CODE_LENGTH } from './codigoOtp.js'

test('email otp codes use the standard six-digit format and keep only numeric digits', () => {
  assert.equal(OTP_CODE_LENGTH, 6)
  assert.equal(normalizarCodigoOtp('ab12c34d56'), '123456')
  assert.equal(normalizarCodigoOtp('1234567'), '123456')
  assert.equal(codigoOtpValido('123456'), true)
  assert.equal(codigoOtpValido('12345'), false)
  assert.equal(codigoOtpValido('1234567'), false)
})
