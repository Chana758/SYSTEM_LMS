import apiClient from '@/api/axios'

// B5.1-B5.4 (Sam): KHQR payments
export const paymentService = {
  // Start (or reuse) a KHQR for one unpaid fine. Amount is decided by the server.
  payFineByKhqr(fineId, currency = 'KHR') {
    return apiClient.post(`/fines/${fineId}/khqr`, { currency })
  },
  // 05/12: cashier — staff types any amount (also the cheap way to test: 100៛)
  counter(amountKhr, currency = 'KHR', note = '') {
    return apiClient.post('/payments/counter', { amount_khr: amountKhr, currency, note: note || undefined })
  },
  // B6.2: deposit of an external member (own, or staff at the desk)
  payDepositByKhqr(memberId, currency = 'KHR') {
    return apiClient.post(`/members/${memberId}/deposit/khqr`, { currency })
  },
  // B8.3: an e-book pass. Only the currency is sent: the price comes from the plan on the server.
  payEbookPassByKhqr(planId, currency = 'KHR') {
    return apiClient.post(`/ebook-plans/${planId}/khqr`, { currency })
  },
  myDeposit() {
    return apiClient.get('/my-deposit')
  },
  // Staff
  deposit(memberId) {
    return apiClient.get(`/members/${memberId}/deposit`)
  },
  requireDeposit(memberId) {
    return apiClient.post(`/members/${memberId}/deposit/require`)
  },
  depositCash(memberId, cash = {}) {
    return apiClient.post(`/members/${memberId}/deposit/cash`, cash)
  },
  refundDeposit(memberId) {
    return apiClient.post(`/members/${memberId}/deposit/refund`)
  },
  // Polled every few seconds by the QR modal; the server asks the bank.
  status(paymentId) {
    return apiClient.get(`/payments/${paymentId}/status`)
  },
  // Staff demo button, test mode only
  simulatePaid(paymentId) {
    return apiClient.post(`/payments/${paymentId}/simulate-paid`)
  },
  // 06/12: staff saw the money in the bank app (same-bank KHQR that Bakong cannot see)
  confirmReceived(paymentId, reference) {
    return apiClient.post(`/payments/${paymentId}/confirm-received`, { reference })
  },
  receipt(paymentId) {
    return apiClient.get(`/payments/${paymentId}/receipt`)
  },
  // End-of-day cash close (staff)
  cashClosing(params = {}) {
    return apiClient.get('/cash-closing', { params })
  },
  saveCashClosing(payload) {
    return apiClient.post('/cash-closing', payload)
  },
  cashClosings() {
    return apiClient.get('/cash-closings')
  },
  // Staff: all payments (KHQR + cash)
  list(params = {}) {
    return apiClient.get('/payments', { params })
  },
  // Member: own receipts
  mine(params = {}) {
    return apiClient.get('/my-payments', { params })
  },
}
