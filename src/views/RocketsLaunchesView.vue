<script setup lang="ts">
import { onMounted, ref, computed, nextTick } from 'vue'
import { useRocketsStore } from '@/stores/rockets'
import { Search, Filter, SortAsc, SortDesc, Loader2, AlertCircle } from 'lucide-vue-next'
import RocketSpecsChart from '@/components/RocketSpecsChart.vue'
import LaunchFrequencyChart from '@/components/LaunchFrequencyChart.vue'

const rocketsStore = useRocketsStore()
const activeTab = ref<'rockets' | 'launches'>('rockets')
const showFilters = ref(false)

const availableYears = computed(() => {
  const years = new Set<number>()
  rocketsStore.launches.forEach(launch => {
    const year = new Date(launch.date_utc).getFullYear()
    years.add(year)
  })
  return Array.from(years).sort((a, b) => b - a)
})

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const retryFetch = () => {
  rocketsStore.clearError()
  if (activeTab.value === 'rockets') {
    rocketsStore.fetchRockets()
  } else {
    rocketsStore.fetchLaunches()
  }
}

const switchTab = async (tab: 'rockets' | 'launches') => {
  activeTab.value = tab
  await nextTick()
  
  if (tab === 'rockets' && rocketsStore.rockets.length === 0) {
    rocketsStore.fetchRockets()
  } else if (tab === 'launches' && rocketsStore.launches.length === 0) {
    rocketsStore.fetchLaunches()
  }
}

const updateRocketSort = (field: keyof typeof rocketsStore.filters) => {
  if (rocketsStore.filters.sortBy === field) {
    rocketsStore.updateFilters({
      sortOrder: rocketsStore.filters.sortOrder === 'asc' ? 'desc' : 'asc'
    })
  } else {
    rocketsStore.updateFilters({
      sortBy: field,
      sortOrder: 'asc'
    })
  }
}

const updateLaunchSort = (field: keyof typeof rocketsStore.launchFilters) => {
  if (rocketsStore.launchFilters.sortBy === field) {
    rocketsStore.updateLaunchFilters({
      sortOrder: rocketsStore.launchFilters.sortOrder === 'asc' ? 'desc' : 'asc'
    })
  } else {
    rocketsStore.updateLaunchFilters({
      sortBy: field,
      sortOrder: 'asc'
    })
  }
}

onMounted(() => {
  rocketsStore.fetchRockets()
})
</script>

<template>
  <div class="space-y-6">
    <div class="text-center">
      <h1 class="text-4xl font-bold text-gray-900 mb-2">Rockets &amp; Launches</h1>
      <p class="text-lg text-gray-600">Explore SpaceX rockets and launch history with interactive visualizations</p>
    </div>

    <div class="border-b border-gray-200">
      <nav class="-mb-px flex space-x-8">
        <button
          @click="switchTab('rockets')"
          :class="[
            'py-2 px-1 border-b-2 font-medium text-sm transition-colors',
            activeTab === 'rockets'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Rockets
        </button>
        <button
          @click="switchTab('launches')"
          :class="[
            'py-2 px-1 border-b-2 font-medium text-sm transition-colors',
            activeTab === 'launches'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
          ]"
        >
          Launches
        </button>
      </nav>
    </div>

    <div v-if="rocketsStore.isLoading" class="flex justify-center items-center py-12">
      <div class="text-center">
        <Loader2 class="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
        <p class="text-gray-600">Loading {{ activeTab }}...</p>
      </div>
    </div>

    <div v-else-if="rocketsStore.hasError" class="text-center py-12">
      <AlertCircle class="h-12 w-12 text-red-500 mx-auto mb-4" />
      <h3 class="text-lg font-semibold text-gray-900 mb-2">Failed to Load Data</h3>
      <p class="text-gray-600 mb-4">{{ rocketsStore.error?.message }}</p>
      <button
        @click="retryFetch"
        class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Try Again
      </button>
    </div>

    <div v-else-if="activeTab === 'rockets'" class="space-y-6">
      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">Filters &amp; Search</h3>
          <button
            @click="showFilters = !showFilters"
            class="flex items-center space-x-2 px-3 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          >
            <Filter class="h-4 w-4" />
            <span>{{ showFilters ? 'Hide' : 'Show' }} Filters</span>
          </button>
        </div>
        
        <div class="space-y-4">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              v-model="rocketsStore.filters.searchTerm"
              type="text"
              placeholder="Search rockets by name, company, or country..."
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div v-if="showFilters" class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="rocketsStore.filters.active"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option :value="undefined">All Rockets</option>
                <option :value="true">Active Only</option>
                <option :value="false">Inactive Only</option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Sort By</label>
              <select
                v-model="rocketsStore.filters.sortBy"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="name">Name</option>
                <option value="first_flight">First Flight</option>
                <option value="success_rate_pct">Success Rate</option>
                <option value="cost_per_launch">Cost per Launch</option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Order</label>
              <select
                v-model="rocketsStore.filters.sortOrder"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Rocket Specifications Comparison</h3>
        <RocketSpecsChart :rockets="rocketsStore.filteredRockets" />
      </div>

      <div class="bg-white rounded-lg shadow-md border border-gray-200">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900">
            Rockets ({{ rocketsStore.filteredRockets.length }})
          </h3>
        </div>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th
                  @click="updateRocketSort('name')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div class="flex items-center space-x-1">
                    <span>Name</span>
                    <SortAsc v-if="rocketsStore.filters.sortBy === 'name' && rocketsStore.filters.sortOrder === 'asc'" class="h-4 w-4" />
                    <SortDesc v-else-if="rocketsStore.filters.sortBy === 'name' && rocketsStore.filters.sortOrder === 'desc'" class="h-4 w-4" />
                  </div>
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Company</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th
                  @click="updateRocketSort('first_flight')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div class="flex items-center space-x-1">
                    <span>First Flight</span>
                    <SortAsc v-if="rocketsStore.filters.sortBy === 'first_flight' && rocketsStore.filters.sortOrder === 'asc'" class="h-4 w-4" />
                    <SortDesc v-else-if="rocketsStore.filters.sortBy === 'first_flight' && rocketsStore.filters.sortOrder === 'desc'" class="h-4 w-4" />
                  </div>
                </th>
                <th
                  @click="updateRocketSort('success_rate_pct')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div class="flex items-center space-x-1">
                    <span>Success Rate</span>
                    <SortAsc v-if="rocketsStore.filters.sortBy === 'success_rate_pct' && rocketsStore.filters.sortOrder === 'asc'" class="h-4 w-4" />
                    <SortDesc v-else-if="rocketsStore.filters.sortBy === 'success_rate_pct' && rocketsStore.filters.sortOrder === 'desc'" class="h-4 w-4" />
                  </div>
                </th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="rocket in rocketsStore.filteredRockets" :key="rocket.id" class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="font-medium text-gray-900">{{ rocket.name }}</div>
                  <div class="text-sm text-gray-500">{{ rocket.type }}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{{ rocket.company }}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span
                    :class="[
                      'px-2 py-1 rounded-full text-xs font-medium',
                      rocket.active
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    ]"
                  >
                    {{ rocket.active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ formatDate(rocket.first_flight) }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ rocket.success_rate_pct }}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div v-else-if="activeTab === 'launches'" class="space-y-6">
      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">Filters &amp; Search</h3>
          <button
            @click="showFilters = !showFilters"
            class="flex items-center space-x-2 px-3 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
          >
            <Filter class="h-4 w-4" />
            <span>{{ showFilters ? 'Hide' : 'Show' }} Filters</span>
          </button>
        </div>
        
        <div class="space-y-4">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              v-model="rocketsStore.launchFilters.searchTerm"
              type="text"
              placeholder="Search launches by name or details..."
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div v-if="showFilters" class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Success</label>
              <select
                v-model="rocketsStore.launchFilters.success"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option :value="undefined">All Launches</option>
                <option :value="true">Successful Only</option>
                <option :value="false">Failed Only</option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select
                v-model="rocketsStore.launchFilters.upcoming"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option :value="undefined">All</option>
                <option :value="true">Upcoming</option>
                <option :value="false">Past</option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Year</label>
              <select
                v-model="rocketsStore.launchFilters.year"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option :value="undefined">All Years</option>
                <option v-for="year in availableYears" :key="year" :value="year">{{ year }}</option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
              <select
                v-model="rocketsStore.launchFilters.sortOrder"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">Launch Frequency Over Time</h3>
        <LaunchFrequencyChart :launches="rocketsStore.filteredLaunches" />
      </div>

      <div class="bg-white rounded-lg shadow-md border border-gray-200">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900">
            Launches ({{ rocketsStore.filteredLaunches.length }})
          </h3>
        </div>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Flight #</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Mission</th>
                <th
                  @click="updateLaunchSort('date_utc')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div class="flex items-center space-x-1">
                    <span>Date</span>
                    <SortAsc v-if="rocketsStore.launchFilters.sortBy === 'date_utc' && rocketsStore.launchFilters.sortOrder === 'asc'" class="h-4 w-4" />
                    <SortDesc v-else-if="rocketsStore.launchFilters.sortBy === 'date_utc' && rocketsStore.launchFilters.sortOrder === 'desc'" class="h-4 w-4" />
                  </div>
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="launch in rocketsStore.filteredLaunches.slice(0, 50)" :key="launch.id" class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                  #{{ launch.flight_number }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="font-medium text-gray-900">{{ launch.name }}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ formatDate(launch.date_utc) }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span
                    v-if="launch.success !== null"
                    :class="[
                      'px-2 py-1 rounded-full text-xs font-medium',
                      launch.success
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    ]"
                  >
                    {{ launch.success ? 'Success' : 'Failed' }}
                  </span>
                  <span
                    v-else-if="launch.upcoming"
                    class="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    Upcoming
                  </span>
                  <span
                    v-else
                    class="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800"
                  >
                    Unknown
                  </span>
                </td>
                <td class="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                  {{ launch.details || 'No details available' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="rocketsStore.filteredLaunches.length > 50" class="p-4 text-center text-sm text-gray-500">
          Showing first 50 of {{ rocketsStore.filteredLaunches.length }} launches
        </div>
      </div>
    </div>
  </div>
</template>