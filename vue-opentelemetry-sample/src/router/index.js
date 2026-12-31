import { createRouter, createWebHashHistory } from 'vue-router'
import OpenTelemetryView from '../views/OpenTelemetryView.vue'

const routes = [
  {
    path: '/',
    name: 'home',
    component: OpenTelemetryView
  },
  {
    path: '/about',
    name: 'about',
    // lazy-loaded: the build puts this view in a separate chunk
    component: () => import('../views/AboutView.vue')
  }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

export default router
