<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import { Rocket, Satellite, TrendingUp, Calendar, AlertCircle, Loader2 } from 'lucide-vue-next'

const dashboardStore = useDashboardStore()

const stats = computed(() => {
  if (!dashboardStore.data) return null
  
  return [
    {
      title: 'Total Rockets',
      value: dashboardStore.data.total_rockets || 0,
      icon: Rocket,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
    },
    {
      title: 'Total Launches',
      value: dashboardStore.data.total_launches || 0,
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
    },
    {
      title: 'Starlink Satellites',
      value: dashboardStore.data.total_starlink_satellites || 0,
      icon: Satellite,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
    },
    {
      title: 'Successful Launches',
      value: dashboardStore.data.successful_launches || 0,
      icon: TrendingUp,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
    },
    {
      title: 'Upcoming Launches',
      value: dashboardStore.data.upcoming_launches || 0,
      icon: Calendar,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
    },
  ]
})

const successRate = computed(() => {
  if (!dashboardStore.data) return 0
  return Math.round(dashboardStore.data.success_rate || 0)
})

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const retryFetch = () => {
  dashboardStore.clearError()
  dashboardStore.fetchDashboardData()
}

onMounted(() => {
  dashboardStore.fetchDashboardData()
})
</script>

<template>
  <div class="space-y-8">
    <div class="text-center">
      <h1 class="text-4xl font-bold text-gray-900 mb-2">SpaceX Dashboard</h1>
      <p class="text-lg text-gray-600">Overview of rockets, launches, and Starlink satellites</p>
    </div>

    <div v-if="dashboardStore.isLoading" class="flex justify-center items-center py-12">
      <div class="text-center">
        <Loader2 class="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
        <p class="text-gray-600">Loading dashboard data...</p>
      </div>
    </div>

    <div v-else-if="dashboardStore.hasError" class="text-center py-12">
      <AlertCircle class="h-12 w-12 text-red-500 mx-auto mb-4" />
      <h3 class="text-lg font-semibold text-gray-900 mb-2">Failed to Load Data</h3>
      <p class="text-gray-600 mb-4">{{ dashboardStore.error?.message }}</p>
      <button
        @click="retryFetch"
        class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Try Again
      </button>
    </div>

    <div v-else-if="dashboardStore.hasData" class="space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div
          v-for="stat in stats"
          :key="stat.title"
          class="bg-white rounded-lg shadow-md p-6 border border-gray-200 hover:shadow-lg transition-shadow"
        >
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-gray-600 mb-1">{{ stat.title }}</p>
              <p class="text-2xl font-bold text-gray-900">{{ stat.value.toLocaleString() }}</p>
            </div>
            <div :class="[stat.bgColor, 'p-3 rounded-full']">
              <component :is="stat.icon" :class="[stat.color, 'h-6 w-6']" />
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Launch Success Rate</h3>
        <div class="flex items-center space-x-4">
          <div class="flex-1">
            <div class="bg-gray-200 rounded-full h-4">
              <div
                class="bg-green-500 h-4 rounded-full transition-all duration-500"
                :style="{ width: `${successRate}%` }"
              ></div>
            </div>
          </div>
          <div class="text-2xl font-bold text-green-600">{{ successRate }}%</div>
        </div>
        <p class="text-sm text-gray-600 mt-2">
          {{ dashboardStore.data.successful_launches || 0 }} successful out of {{ dashboardStore.data.total_launches || 0 }} total launches
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-white rounded-lg shadow-md border border-gray-200">
          <div class="p-6 border-b border-gray-200">
            <h3 class="text-lg font-semibold text-gray-900">Latest Launch</h3>
          </div>
          <div class="p-6">
            <div v-if="!dashboardStore.data.latest_launch" class="text-center py-8">
              <Calendar class="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p class="text-gray-600">No latest launch available</p>
            </div>
            <div v-else class="space-y-3">
              <h4 class="font-medium text-gray-900">{{ dashboardStore.data.latest_launch.name }}</h4>
              <p class="text-sm text-gray-600">Flight #{{ dashboardStore.data.latest_launch.flight_number }}</p>
              <p class="text-sm text-gray-500">{{ formatDate(dashboardStore.data.latest_launch.date_utc) }}</p>
              <div class="flex items-center space-x-3">
                <span
                  v-if="dashboardStore.data.latest_launch.success !== null"
                  :class="[
                    'px-2 py-1 rounded-full text-xs font-medium',
                    dashboardStore.data.latest_launch.success
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  ]"
                >
                  {{ dashboardStore.data.latest_launch.success ? 'Success' : 'Failed' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="bg-white rounded-lg shadow-md border border-gray-200">
          <div class="p-6 border-b border-gray-200">
            <h3 class="text-lg font-semibold text-gray-900">Next Launch</h3>
          </div>
          <div class="p-6">
            <div v-if="!dashboardStore.data.next_launch" class="text-center py-8">
              <Calendar class="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p class="text-gray-600">No upcoming launch available</p>
            </div>
            <div v-else class="space-y-3">
              <h4 class="font-medium text-gray-900">{{ dashboardStore.data.next_launch.name }}</h4>
              <p class="text-sm text-gray-600">Flight #{{ dashboardStore.data.next_launch.flight_number }}</p>
              <p class="text-sm text-gray-500">{{ formatDate(dashboardStore.data.next_launch.date_utc) }}</p>
              <div class="flex items-center space-x-3">
                <span
                  v-if="dashboardStore.data.next_launch.upcoming"
                  class="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  Upcoming
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>