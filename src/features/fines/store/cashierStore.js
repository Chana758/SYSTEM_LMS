import { defineStore } from 'pinia'

// 05/12: one cashier pop-up for the whole app; any money page opens it (Fines, Scan, Payments)
export const useCashierStore = defineStore('cashier', {
  state: () => ({ isOpen: false }),
  actions: {
    open() { this.isOpen = true },
    close() { this.isOpen = false },
  },
})
