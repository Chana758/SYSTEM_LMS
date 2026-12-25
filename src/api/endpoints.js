export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    CREATE_LIBRARIAN: '/auth/create-librarian',
    UPDATE_AVATAR: '/auth/profile/avatar',
    REMOVE_AVATAR: '/auth/profile/avatar',
    UPDATE_ACCOUNT: '/auth/profile/account',
    CHANGE_PASSWORD: '/auth/change-password',
    QR_TOKEN_STATUS: '/auth/qr-token/status',
    QR_TOKEN_REVOKE: '/auth/qr-token/revoke',
    QR_TOKEN_GENERATE_FOR: (userId) => `/auth/users/${userId}/qr-token/generate`,
    PENDING_CARDS: '/auth/pending-cards',
    CONFIG: '/auth/config',
    ACTIVATE: '/auth/activate',
    LOGOUT_ALL: '/auth/logout-all',
    VERIFY_PASSWORD: '/auth/verify-password',
    RESET_CREDENTIALS: (userId) => `/auth/users/${userId}/reset-credentials`,
  },

  MEMBER_ACCOUNTS: {
    PENDING: '/member-accounts/pending',
    IMPORT: '/member-accounts/import',
    APPROVE: (id) => `/member-accounts/${id}/approve`,
    REJECT: (id) => `/member-accounts/${id}/reject`,
  },

  MEMBERS: {
    LIST: '/members',
    CREATE: '/members',
    SHOW: (id) => `/members/${id}`,
    UPDATE: (id) => `/members/${id}`,
    DELETE: (id) => `/members/${id}`,
    RESTORE: (id) => `/members/${id}/restore`,
    MY_PROFILE: '/member/profile',
  },

  LIBRARIANS: {
    LIST: '/librarians',
    CREATE: '/librarians',
    SHOW: (id) => `/librarians/${id}`,
    UPDATE: (id) => `/librarians/${id}`,
    DELETE: (id) => `/librarians/${id}`,
  },
  USERS: {
    CHANGE_ROLE: (userId) => `/users/${userId}/role`,
  },
  BOOKS: {
    LIST: '/books',
    CREATE: '/books',
    SHOW: (id) => `/books/${id}`,
    UPDATE: (id) => `/books/${id}`,
    DELETE: (id) => `/books/${id}`,
    ADD_COPIES: (id) => `/books/${id}/add-copies`,
    POPULAR: '/books/popular',
    REVIEWS: (id) => `/books/${id}/reviews`,
    REVIEW_DELETE: (reviewId) => `/books/reviews/${reviewId}`,
  },
  BOOK_COPIES: {
    UPDATE: (id) => `/book-copies/${id}`,
    DELETE: (id) => `/book-copies/${id}`,
  },

  CATEGORIES: {
    LIST: '/categories',
    CREATE: '/categories',
    UPDATE: (id) => `/categories/${id}`,
    DELETE: (id) => `/categories/${id}`,
  },

  MEMBERSHIP_TYPES: {
    LIST: '/membership-types',
    CREATE: '/membership-types',
    UPDATE: (id) => `/membership-types/${id}`,
    DELETE: (id) => `/membership-types/${id}`,
  },

  BORROWS: {
    LIST: '/borrows',
    CREATE: '/borrows',
    SHOW: (id) => `/borrows/${id}`,
    RETURN: (id) => `/borrows/${id}/return`,
    RENEW: (id) => `/borrows/${id}/renew`,
    MY_BORROWS: '/my-borrows',
  },

  RESERVATIONS: {
    LIST: '/reservations',
    STATS: '/reservations/stats',
    MY_LIST: '/reservations/my-list',
    CREATE: '/reservations',
    SHOW: (id) => `/reservations/${id}`,
    CANCEL: (id) => `/reservations/${id}/cancel`,
    FULFILL: (id) => `/reservations/${id}/fulfill`,
  },

  FINES: {
    LIST: '/fines',
    SUMMARY: '/fines/summary',
    CREATE: '/fines',
    SHOW: (id) => `/fines/${id}`,
    UPDATE: (id) => `/fines/${id}`,
    PAY: (id) => `/fines/${id}/pay`,
    WAIVE: (id) => `/fines/${id}/waive`,
    MY_FINES: '/my-fines',
  },

  NOTIFICATIONS: {
    LIST: '/notifications',
    UNREAD_COUNT: '/notifications/unread-count',
    SHOW: (id) => `/notifications/${id}`,
    MARK_READ: (id) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    DELETE: (id) => `/notifications/${id}`,
    SEND: '/notifications',
  },

  EBOOKS: {
    LIST: '/ebooks',
    // Categories with their e-book count; empty ones are left out
    CATEGORIES: '/ebooks/categories',
    CREATE: '/ebooks',
    SHOW: (id) => `/ebooks/${id}`,
    UPDATE: (id) => `/ebooks/${id}`,
    DELETE: (id) => `/ebooks/${id}`,
    // The file itself: needs the login token, permission checked every time, never a download
    FILE: (id) => `/ebooks/${id}/file`,
    DOWNLOAD: (id) => `/ebooks/${id}/download`,
    GET_PROGRESS: (id) => `/ebooks/${id}/progress`,
    UPDATE_PROGRESS: (id) => `/ebooks/${id}/progress`,
    TOGGLE_FAVORITE: (id) => `/ebooks/${id}/favorite`,
    MY_FAVORITES: '/my-favorites',
  },
  // B8.3: e-book pass (one pass opens every paid e-book)
  EBOOK_PASS: {
    PLANS: '/ebook-plans',
    MINE: '/my-ebook-pass',
    BUY: (planId) => `/ebook-plans/${planId}/khqr`,
    UPDATE_PLAN: (planId) => `/ebook-plans/${planId}`, // admin
    SETTINGS: '/ebook-settings', // admin
  },

  PREFERENCES: {
    SHOW: '/auth/profile/preferences',
    UPDATE: '/auth/profile/preferences',
  },

  SETTINGS: {
    BRANDING: '/branding',
    UPDATE_BRANDING: '/settings/branding',
    LIST: '/settings',
    CREATE: '/settings',
    UPDATE: (id) => `/settings/${id}`,
    DELETE: (id) => `/settings/${id}`,
  },

  BACKUP: {
    HISTORY: '/settings/backup/history',
    CREATE: '/settings/backup/create',
  },

  REPORTS: {
    BORROW: '/admin/reports/borrow',
    FINE: '/admin/reports/fine',
    USER: '/admin/reports/user',
    STOCK: '/admin/reports/stock',
    EXPORT: '/admin/reports/export',
    LIST: '/admin/reports',
    DELETE: (id) => `/admin/reports/${id}`,
  },

  SCAN: {
    STORE: '/scan',
    HISTORY: '/scan/history',
    SUMMARY: '/scan/summary',
  },

  // Phone-as-scanner: the laptop creates a session, the phone sends barcodes to it.
  REMOTE_SCAN: {
    CREATE_SESSION: '/remote-scan/session',
    STATUS: (sessionId) => `/remote-scan/${sessionId}/status`,
    SUBMIT: (sessionId) => `/remote-scan/${sessionId}/submit`,
  },

  DASHBOARD: {
    STATS: '/dashboard',
    RECENT_ACTIVITIES: '/dashboard/recent-activities',
    REVENUE_CHART: '/dashboard/revenue-chart',
  },

  CHATBOT: {
    HISTORY: '/chatbot/history',
    SEND: '/chatbot',
    CLEAR_HISTORY: '/chatbot/history',
  },

  RECOMMENDATIONS: {
    LIST: '/recommendations',
    MARK_CLICKED: (bookId) => `/recommendations/${bookId}/click`,
  },
}