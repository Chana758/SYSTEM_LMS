import apiClient from '@/api/axios'
import { ENDPOINTS } from '@/api/endpoints'

export const ebookService = {
  getEbooks(params) {
    return apiClient.get(ENDPOINTS.EBOOKS.LIST, { params })
  },
  getCategories() {
    return apiClient.get(ENDPOINTS.EBOOKS.CATEGORIES)
  },
  getEbook(id) {
    return apiClient.get(ENDPOINTS.EBOOKS.SHOW(id))
  },
  /**
   * Where the reader loads the file from, and the login headers to send with it.
   * pdf.js fetches it itself (httpHeaders); there is no link that works without login.
   */
  fileRequest(id) {
    const base = (apiClient.defaults.baseURL || '').replace(/\/$/, '')
    const url = new URL(base + ENDPOINTS.EBOOKS.FILE(id), window.location.href).href
    const token = localStorage.getItem('access_token')
    return { url, httpHeaders: token ? { Authorization: `Bearer ${token}` } : {} }
  },
  // The whole file as data (EPUB reader), sent with the login token like any API call
  fileData(id) {
    return apiClient.get(ENDPOINTS.EBOOKS.FILE(id), { responseType: 'arraybuffer' })
  },
  // The file to save (only when the e-book may be downloaded)
  download(id) {
    return apiClient.post(ENDPOINTS.EBOOKS.DOWNLOAD(id), null, { responseType: 'blob' })
  },
  create(formData) {
    return apiClient.post(ENDPOINTS.EBOOKS.CREATE, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  update(id, formData) {
    formData.append('_method', 'PUT')
    return apiClient.post(ENDPOINTS.EBOOKS.UPDATE(id), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  remove(id) {
    return apiClient.delete(ENDPOINTS.EBOOKS.DELETE(id))
  },
  getProgress(id) {
    return apiClient.get(ENDPOINTS.EBOOKS.GET_PROGRESS(id))
  },
  updateProgress(id, payload) {
    return apiClient.put(ENDPOINTS.EBOOKS.UPDATE_PROGRESS(id), payload)
  },
  toggleFavorite(id) {
    return apiClient.post(ENDPOINTS.EBOOKS.TOGGLE_FAVORITE(id))
  },
  getMyFavorites(params) {
    return apiClient.get(ENDPOINTS.EBOOKS.MY_FAVORITES, { params })
  },

  // B8.3: e-book pass. Prices always come from the server (buying sends only the currency).
  getPassPlans() {
    return apiClient.get(ENDPOINTS.EBOOK_PASS.PLANS)
  },
  getMyPass() {
    return apiClient.get(ENDPOINTS.EBOOK_PASS.MINE)
  },
  updatePassPlan(planId, payload) {
    return apiClient.put(ENDPOINTS.EBOOK_PASS.UPDATE_PLAN(planId), payload)
  },
  getPassSettings() {
    return apiClient.get(ENDPOINTS.EBOOK_PASS.SETTINGS)
  },
  updatePassSettings(payload) {
    return apiClient.put(ENDPOINTS.EBOOK_PASS.SETTINGS, payload)
  },
}