import { defineStore } from 'pinia'
import apiClient from '@/api/axios'

// Shared ៛ / $ choice (top bar switch). Amounts are stored in Riel;
// the screen converts them with the rate the admin sets in System Settings.
const KEY = 'currency'
const read = () => (localStorage.getItem(KEY) === 'USD' ? 'USD' : localStorage.getItem(KEY) === 'KHR' ? 'KHR' : null)

export const useCurrencyStore = defineStore('currency', {
  state: () => ({
    currency: read() || 'KHR',
    // Members always see Riel: fines and KHQR are charged in Riel, so a $ view
    // (fixed-rate conversion) would show a number they never actually pay.
    rielOnly: false,
    rate: Number(localStorage.getItem('exchange_rate')) || 4100, // Riel per 1 USD
    loaded: false,
    // Currencies a KHQR can be made in (the bank account may take only Riel)
    khqrCurrencies: ['KHR', 'USD'],
  }),

  getters: {
    isUsd: (s) => s.currency === 'USD',
  },

  actions: {
    set(currency) {
      if (this.rielOnly) return
      this.currency = currency === 'USD' ? 'USD' : 'KHR'
      localStorage.setItem(KEY, this.currency)
    },
    setRielOnly(on) {
      this.rielOnly = !!on
      this.currency = on ? 'KHR' : (read() || 'KHR')
    },
    toggle() {
      this.set(this.isUsd ? 'KHR' : 'USD')
    },
    // Rate + school default (used only until the user picks a currency themselves)
    async loadConfig() {
      try {
        const { data } = await apiClient.get('/payment-config')
        this.rate = Number(data.exchange_rate) || this.rate
        localStorage.setItem('exchange_rate', String(this.rate))
        if (!read() && !this.rielOnly && data.default_currency) this.currency = data.default_currency
        if (Array.isArray(data.khqr_currencies) && data.khqr_currencies.length) this.khqrCurrencies = data.khqr_currencies
      } catch {
        // keep the last known rate
      } finally {
        this.loaded = true
      }
    },
  },
})
