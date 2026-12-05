export default [
  {
    path: '/books',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { middleware: 'auth' },
    children: [
      {
        path: '',
        name: 'book-list',
        component: () => import('@/features/catalog/pages/BookListPage.vue'),
      },
      {
        path: 'categories',
        name: 'category-list',
        component: () => import('@/features/catalog/pages/CategoryListPage.vue'),
        meta: { roles: ['admin', 'librarian'] },
      },
      {
        // 05/12: barcode stickers for copies
        path: 'labels',
        name: 'book-labels',
        component: () => import('@/features/catalog/pages/LabelPrintPage.vue'),
        meta: { roles: ['admin', 'librarian'] },
      },
      {
        path: ':id',
        name: 'book-detail',
        component: () => import('@/features/catalog/pages/BookDetailPage.vue'),
      },
    ],
  },
  {
    // B6.5 public catalogue — no login
    path: '/catalog',
    name: 'public-catalog',
    component: () => import('@/features/catalog/pages/PublicCatalogPage.vue'),
  },
]
