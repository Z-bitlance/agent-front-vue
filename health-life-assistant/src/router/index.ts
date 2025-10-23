import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/Home.vue'),
    },
    {
      path: '/diet',
      name: 'diet',
      component: () => import('../views/Diet.vue'),
    },
    {
      path: '/exercise',
      name: 'exercise',
      component: () => import('../views/Exercise.vue'),
    },
    {
      path: '/health',
      name: 'health',
      component: () => import('../views/Health.vue'),
    },
    {
      path: '/analysis',
      name: 'analysis',
      component: () => import('../views/Analysis.vue'),
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/Settings.vue'),
    },
    {
      path: '/ai',
      name: 'ai',
      component: () => import('../views/AI/AIWorkspace.vue'),
    },
  ],
})

export default router
