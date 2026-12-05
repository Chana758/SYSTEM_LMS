import { defineStore } from 'pinia'
import { catalogService } from '../services/catalogService'

export const useCatalogStore = defineStore('catalog', {
  state: () => ({
    books: [],
    popularBooks: [],
    categories: [],
    currentBook: null,
    reviews: [],
    loading: false,
    errors: {},
    filters: { search: '', category_id: '', status: '' },
    pagination: { current_page: 1, per_page: 15, total: 0, last_page: 1 },
  }),

  actions: {
    // ---- Books ----

    // Fetch a page of books using the current filters
    async fetchBooks(page) {
      if (page) this.pagination.current_page = page
      this.loading = true
      this.errors = {}
      try {
        const { data } = await catalogService.listBooks({
          search: this.filters.search || undefined,
          category_id: this.filters.category_id || undefined,
          status: this.filters.status || undefined,
          page: this.pagination.current_page,
          per_page: this.pagination.per_page,
        })
        this.books = data.data
        this.pagination = {
          current_page: data.current_page,
          per_page: data.per_page,
          total: data.total,
          last_page: data.last_page,
        }
      } catch (e) {
        this.errors = e.response?.data?.errors || { general: 'Failed to fetch books' }
      } finally {
        this.loading = false
      }
    },

    async fetchPopularBooks(limit = 6) {
      try {
        const { data } = await catalogService.fetchPopularBooks(limit)
        this.popularBooks = data
      } catch (e) {
        console.error('fetchPopularBooks failed:', e.response?.data || e.message)
      }
    },

    async fetchBook(id) {
      this.loading = true
      try {
        const { data } = await catalogService.showBook(id)
        this.currentBook = data
        this.reviews = data.reviews || []
      } finally {
        this.loading = false
      }
    },

    async createBook(payload) {
      this.loading = true
      this.errors = {}
      try {
        const { data } = await catalogService.createBook(payload)
        return { success: true, message: data.message, data: data.book }
      } catch (e) {
        this.errors = e.response?.data?.errors || {}
        return { success: false, message: e.response?.data?.message || 'Failed to create book' }
      } finally {
        this.loading = false
      }
    },

    async updateBook(id, payload) {
      this.loading = true
      this.errors = {}
      try {
        const { data } = await catalogService.updateBook(id, payload)
        return { success: true, message: data.message, data: data.book }
      } catch (e) {
        this.errors = e.response?.data?.errors || {}
        return { success: false, message: e.response?.data?.message || 'Failed to update book' }
      } finally {
        this.loading = false
      }
    },

    async deleteBook(id) {
      try {
        const { data } = await catalogService.deleteBook(id)
        this.books = this.books.filter((b) => b.id !== id)
        return { success: true, message: data.message }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to delete book' }
      }
    },

    // ---- Reviews ----

    async fetchReviews(bookId) {
      try {
        const { data } = await catalogService.listReviews(bookId)
        this.reviews = data.data
      } catch (e) {
        console.error('fetchReviews failed:', e.response?.data || e.message)
      }
    },

    async submitReview(bookId, payload) {
      try {
        const { data } = await catalogService.submitReview(bookId, payload)
        return { success: true, message: data.message, data: data.review }
      } catch (e) {
        return { success: false, code: e.response?.data?.code, message: e.response?.data?.message || 'Failed to submit review', errors: e.response?.data?.errors }
      }
    },

    async deleteReview(reviewId) {
      try {
        const { data } = await catalogService.deleteReview(reviewId)
        return { success: true, message: data.message }
      } catch (e) {
        return { success: false, code: e.response?.data?.code, message: e.response?.data?.message || 'Failed to delete review' }
      }
    },

    // ---- Book copies ----

    async addCopies(id, quantity, barcodes = null) {
      try {
        const { data } = await catalogService.addCopies(id, quantity, barcodes)
        return { success: true, message: data.message, data: data.book }
      } catch (e) {
        const res = e.response?.data
        return { success: false, message: (res?.errors && Object.values(res.errors)[0]?.[0]) || res?.message || 'Failed to add copies' }
      }
    },

    async updateCopy(id, payload) {
      try {
        const { data } = await catalogService.updateCopy(id, payload)
        return { success: true, message: data.message, data: data.data }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to update copy' }
      }
    },

    async deleteCopy(id) {
      try {
        const { data } = await catalogService.deleteCopy(id)
        return { success: true, message: data.message }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to remove copy' }
      }
    },

    // ---- Categories ----

    async fetchCategories() {
      this.loading = true
      this.errors = {}
      try {
        const { data } = await catalogService.listCategories()
        // Accept either a plain array or a paginated { data: [] } response
        this.categories = Array.isArray(data) ? data : (data.data ?? [])
      } catch (e) {
        console.error('fetchCategories failed:', e.response?.status, e.response?.data || e.message)
        this.errors = { general: e.response?.data?.message || 'Failed to load categories' }
        this.categories = []
      } finally {
        this.loading = false
      }
    },

    async createCategory(payload) {
      try {
        const { data } = await catalogService.createCategory(payload)
        return { success: true, message: data.message, data: data.category }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to create category', errors: e.response?.data?.errors }
      }
    },

    async updateCategory(id, payload) {
      try {
        const { data } = await catalogService.updateCategory(id, payload)
        return { success: true, message: data.message, data: data.category }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to update category', errors: e.response?.data?.errors }
      }
    },

    async deleteCategory(id) {
      try {
        const { data } = await catalogService.deleteCategory(id)
        this.categories = this.categories.filter((c) => c.id !== id)
        return { success: true, message: data.message }
      } catch (e) {
        return { success: false, message: e.response?.data?.message || 'Failed to delete category' }
      }
    },
  },
})