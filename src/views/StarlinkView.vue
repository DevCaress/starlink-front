<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useStarlinkStore } from '@/stores/starlink'
import { Search, Filter, SortAsc, SortDesc, Loader2, AlertCircle, Satellite, Globe } from 'lucide-vue-next'
import StarlinkOrbitChart from '@/components/StarlinkOrbitChart.vue'
import StarlinkStatsChart from '@/components/StarlinkStatsChart.vue'

const starlinkStore = useStarlinkStore()
const showFilters = ref(false)
const selectedView = ref<'table' | 'stats'>('table')

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

const formatNumber = (num: number | null | undefined) => {
  if (num === null || num === undefined) return 'N/A'
  return num.toLocaleString()
}

const formatHeight = (height: number | null | undefined) => {
  if (height === null || height === undefined) return 'N/A'
  return `${height.toFixed(1)} km`
}

const retryFetch = () => {
  starlinkStore.clearError()
  starlinkStore.fetchSatellites()
}

const updateSort = (field: keyof typeof starlinkStore.filters) => {
  if (starlinkStore.filters.sortBy === field) {
    starlinkStore.updateFilters({
      sortOrder: starlinkStore.filters.sortOrder === 'asc' ? 'desc' : 'asc'
    })
  } else {
    starlinkStore.updateFilters({
      sortBy: field,
      sortOrder: 'asc'
    })
  }
}

const clearFilters = () => {
  starlinkStore.updateFilters({
    version: undefined,
    heightMin: undefined,
    heightMax: undefined,
    searchTerm: '',
    sortBy: 'spaceTrack.CREATION_DATE',
    sortOrder: 'desc'
  })
}

onMounted(() => {
  starlinkStore.fetchSatellites()
})
</script>

<template>
  <div class="space-y-6">
    <div class="text-center">
      <h1 class="text-4xl font-bold text-gray-900 mb-2">Starlink Satellites</h1>
      <p class="text-lg text-gray-600">Explore SpaceX's Starlink constellation with orbital data and statistics</p>
    </div>

    <div v-if="starlinkStore.loading" class="flex justify-center items-center py-12">
      <div class="text-center">
        <Loader2 class="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
        <p class="text-gray-600">Loading Starlink satellites...</p>
      </div>
    </div>

    <div v-else-if="starlinkStore.error" class="text-center py-12">
      <AlertCircle class="h-12 w-12 text-red-500 mx-auto mb-4" />
      <h3 class="text-lg font-semibold text-gray-900 mb-2">Failed to Load Data</h3>
      <p class="text-gray-600 mb-4">{{ starlinkStore.error.message }}</p>
      <button
        @click="retryFetch"
        class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
      >
        Try Again
      </button>
    </div>

    <div v-else class="space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div class="flex items-center">
            <Satellite class="h-8 w-8 text-blue-600" />
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Total Satellites</p>
              <p class="text-2xl font-bold text-gray-900">{{ formatNumber(starlinkStore.satelliteStats.total) }}</p>
            </div>
          </div>
        </div>
        
        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div class="flex items-center">
            <Globe class="h-8 w-8 text-green-600" />
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">With Position Data</p>
              <p class="text-2xl font-bold text-gray-900">{{ formatNumber(starlinkStore.satelliteStats.withPosition) }}</p>
            </div>
          </div>
        </div>
        
        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div class="flex items-center">
            <div class="h-8 w-8 bg-purple-600 rounded-full flex items-center justify-center">
              <span class="text-white font-bold text-sm">H</span>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Avg Height</p>
              <p class="text-2xl font-bold text-gray-900">{{ formatHeight(starlinkStore.satelliteStats.averageHeight) }}</p>
            </div>
          </div>
        </div>
        
        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <div class="flex items-center">
            <div class="h-8 w-8 bg-orange-600 rounded-full flex items-center justify-center">
              <span class="text-white font-bold text-sm">V</span>
            </div>
            <div class="ml-4">
              <p class="text-sm font-medium text-gray-600">Versions</p>
              <p class="text-2xl font-bold text-gray-900">{{ Object.keys(starlinkStore.satelliteStats.byVersion).length }}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-center">
        <div class="bg-gray-100 p-1 rounded-lg">
          <button
            @click="selectedView = 'table'"
            :class="[
              'px-4 py-2 rounded-md text-sm font-medium transition-colors',
              selectedView === 'table'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            ]"
          >
            Satellite Data
          </button>
          <button
            @click="selectedView = 'stats'"
            :class="[
              'px-4 py-2 rounded-md text-sm font-medium transition-colors',
              selectedView === 'stats'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            ]"
          >
            Statistics &amp; Charts
          </button>
        </div>
      </div>

      <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-semibold text-gray-900">Filters &amp; Search</h3>
          <div class="flex space-x-2">
            <button
              @click="clearFilters"
              class="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
            >
              Clear All
            </button>
            <button
              @click="showFilters = !showFilters"
              class="flex items-center space-x-2 px-3 py-2 text-sm bg-gray-100 rounded-md hover:bg-gray-200 transition-colors"
            >
              <Filter class="h-4 w-4" />
              <span>{{ showFilters ? 'Hide' : 'Show' }} Filters</span>
            </button>
          </div>
        </div>
        
        <div class="space-y-4">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              v-model="starlinkStore.filters.searchTerm"
              type="text"
              placeholder="Search satellites by ID or object name..."
              class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div v-if="showFilters" class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Version</label>
              <select
                v-model="starlinkStore.filters.version"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option :value="undefined">All Versions</option>
                <option v-for="version in starlinkStore.uniqueVersions" :key="version" :value="version">
                  {{ version }}
                </option>
              </select>
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Min Height (km)</label>
              <input
                v-model.number="starlinkStore.filters.heightMin"
                type="number"
                placeholder="e.g. 400"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Max Height (km)</label>
              <input
                v-model.number="starlinkStore.filters.heightMax"
                type="number"
                placeholder="e.g. 600"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">Sort Order</label>
              <select
                v-model="starlinkStore.filters.sortOrder"
                class="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="desc">Newest First</option>
                <option value="asc">Oldest First</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div v-if="selectedView === 'table'" class="bg-white rounded-lg shadow-md border border-gray-200">
        <div class="p-6 border-b border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900">
            Satellites ({{ starlinkStore.filteredSatellites.length }})
          </h3>
        </div>
        <div class="overflow-x-auto">
          <table class="min-w-full divide-y divide-gray-200">
            <thead class="bg-gray-50">
              <tr>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Satellite ID</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Version</th>
                <th
                  @click="updateSort('spaceTrack.CREATION_DATE')"
                  class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  <div class="flex items-center space-x-1">
                    <span>Launch Date</span>
                    <SortAsc v-if="starlinkStore.filters.sortBy === 'spaceTrack.CREATION_DATE' && starlinkStore.filters.sortOrder === 'asc'" class="h-4 w-4" />
                    <SortDesc v-else-if="starlinkStore.filters.sortBy === 'spaceTrack.CREATION_DATE' && starlinkStore.filters.sortOrder === 'desc'" class="h-4 w-4" />
                  </div>
                </th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Height (km)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Velocity (km/s)</th>
                <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Position</th>
              </tr>
            </thead>
            <tbody class="bg-white divide-y divide-gray-200">
              <tr v-for="satellite in starlinkStore.filteredSatellites.slice(0, 100)" :key="satellite.id" class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap">
                  <div class="font-medium text-gray-900">{{ satellite.spaceTrack?.OBJECT_NAME || satellite.id }}</div>
                  <div class="text-sm text-gray-500">ID: {{ satellite.id }}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span class="px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {{ satellite.version || 'Unknown' }}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ satellite.spaceTrack?.CREATION_DATE ? formatDate(satellite.spaceTrack.CREATION_DATE) : 'N/A' }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ formatHeight(satellite.height_km) }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {{ satellite.velocity_kms ? `${satellite.velocity_kms.toFixed(2)} km/s` : 'N/A' }}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  <div v-if="satellite.latitude && satellite.longitude">
                    <div>Lat: {{ satellite.latitude.toFixed(2)}}&deg;</div>
                    <div>Lng: {{ satellite.longitude.toFixed(2)}}&deg;</div>
                  </div>
                  <div v-else class="text-gray-400">No position data</div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div v-if="starlinkStore.filteredSatellites.length > 100" class="p-4 text-center text-sm text-gray-500">
          Showing first 100 of {{ starlinkStore.filteredSatellites.length }} satellites
        </div>
      </div>

      <div v-else-if="selectedView === 'stats'" class="space-y-6">
        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">Orbital Height Distribution</h3>
          <StarlinkOrbitChart :satellites="starlinkStore.filteredSatellites" />
        </div>

        <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
          <h3 class="text-lg font-semibold text-gray-900 mb-4">Satellites by Version</h3>
          <StarlinkStatsChart :satellites="starlinkStore.filteredSatellites" />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h4 class="text-md font-semibold text-gray-900 mb-4">Height Statistics</h4>
            <div class="space-y-3">
              <div class="flex justify-between">
                <span class="text-gray-600">Average Height:</span>
                <span class="font-medium">{{ formatHeight(starlinkStore.satelliteStats.averageHeight) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Minimum Height:</span>
                <span class="font-medium">{{ formatHeight(starlinkStore.satelliteStats.minHeight) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">Maximum Height:</span>
                <span class="font-medium">{{ formatHeight(starlinkStore.satelliteStats.maxHeight) }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-gray-600">With Height Data:</span>
                <span class="font-medium">{{ formatNumber(starlinkStore.satelliteStats.withHeight) }}</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-lg shadow-md p-6 border border-gray-200">
            <h4 class="text-md font-semibold text-gray-900 mb-4">Version Breakdown</h4>
            <div class="space-y-3">
              <div v-for="(count, version) in starlinkStore.satelliteStats.byVersion" :key="version" class="flex justify-between">
                <span class="text-gray-600">{{ version }}:</span>
                <span class="font-medium">{{ formatNumber(count) }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>