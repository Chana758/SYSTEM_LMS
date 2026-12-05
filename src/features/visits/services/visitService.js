import apiClient from '@/api/axios'

// Library door: kiosk check-in/out, visits, kiosk devices, login logs (Sam, B4.4-B4.9)
export const visitService = {
  // Kiosk tablet (role "kiosk")
  kioskMe() {
    return apiClient.get('/kiosk/me')
  },
  // The tablet joins with the admin's 6-digit code; only staff can take it off the door
  kioskPair(code) {
    return apiClient.post('/kiosk/pair', { code })
  },
  kioskSignOut(login, password) {
    return apiClient.post('/kiosk/sign-out', { login, password })
  },
  kioskScan(code) {
    return apiClient.post('/kiosk/scan', { code })
  },
  kioskGuest(payload) {
    return apiClient.post('/kiosk/guest', payload)
  },
  kioskGuests() {
    return apiClient.get('/kiosk/guests')
  },
  kioskGuestOut(visitId) {
    return apiClient.post(`/kiosk/guests/${visitId}/out`)
  },
  // Self-checkout (B4.16/17)
  selfStart(code, pin) {
    return apiClient.post('/kiosk/self/start', { code, pin })
  },
  selfBorrow(token, barcode) {
    return apiClient.post('/kiosk/self/borrow', { token, barcode })
  },
  selfFinish(token) {
    return apiClient.post('/kiosk/self/finish', { token })
  },

  // Member
  myCardCode() {
    return apiClient.get('/my-card/code')
  },
  myVisits() {
    return apiClient.get('/my-visits')
  },
  myLoginLogs() {
    return apiClient.get('/auth/my-login-logs')
  },

  // Staff
  list(params = {}) {
    return apiClient.get('/visits', { params })
  },
  stats(params = {}) {
    return apiClient.get('/visits/stats', { params })
  },
  checkIn(payload) {
    return apiClient.post('/visits/check-in', payload)
  },
  checkOut(visitId) {
    return apiClient.post(`/visits/${visitId}/check-out`)
  },

  // Admin
  devices() {
    return apiClient.get('/kiosk-devices')
  },
  createDevice(payload) {
    return apiClient.post('/kiosk-devices', payload)
  },
  updateDevice(id, payload) {
    return apiClient.put(`/kiosk-devices/${id}`, payload)
  },
  deleteDevice(id) {
    return apiClient.delete(`/kiosk-devices/${id}`)
  },
  pairCode(id) {
    return apiClient.post(`/kiosk-devices/${id}/pair-code`)
  },
  unpair(id) {
    return apiClient.post(`/kiosk-devices/${id}/unpair`)
  },
  doorKey(id) {
    return apiClient.post(`/kiosk-devices/${id}/door-key`)
  },
  testDoor(id) {
    return apiClient.post(`/kiosk-devices/${id}/test-door`)
  },
  settings() {
    return apiClient.get('/visit-settings')
  },
  saveSettings(payload) {
    return apiClient.put('/visit-settings', payload)
  },
  loginLogs(params = {}) {
    return apiClient.get('/login-logs', { params })
  },
  loginSummary() {
    return apiClient.get('/login-logs/summary')
  },
}
