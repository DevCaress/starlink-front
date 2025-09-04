import { createRouter, createWebHistory } from 'vue-router'
import DashboardView from '@/views/DashboardView.vue'
import RocketsLaunchesView from '@/views/RocketsLaunchesView.vue'
import StarlinkView from '@/views/StarlinkView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: DashboardView,
    },
    {
      path: '/rockets-launches',
      name: 'rockets-launches',
      component: RocketsLaunchesView,
    },
    {
      path: '/starlink',
      name: 'starlink',
      component: StarlinkView,
    },
  ],
})

export default router
