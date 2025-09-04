<script setup lang="ts">
import { RouterLink, useRoute } from 'vue-router'
import { Rocket, Satellite, BarChart3 } from 'lucide-vue-next'

const route = useRoute()
</script>

<template>
  <nav class="bg-white shadow-lg border-b border-gray-200">
    <div class="container mx-auto px-4">
      <div class="flex justify-between items-center h-16">
        <div class="flex items-center space-x-3">
          <Rocket class="h-8 w-8 text-blue-600" />
          <h1 class="text-xl font-bold text-gray-900">SpaceX Data Explorer</h1>
        </div>

        <div class="flex space-x-8">
          <RouterLink
            to="/"
            class="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200"
            :class="{
              'bg-blue-100 text-blue-700': route.name === 'dashboard',
              'text-gray-600 hover:text-gray-900 hover:bg-gray-100': route.name !== 'dashboard'
            }"
          >
            <BarChart3 class="h-4 w-4" />
            <span>Dashboard</span>
          </RouterLink>

          <RouterLink
            to="/rockets-launches"
            class="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200"
            :class="{
              'bg-blue-100 text-blue-700': route.name === 'rockets-launches',
              'text-gray-600 hover:text-gray-900 hover:bg-gray-100': route.name !== 'rockets-launches'
            }"
          >
            <Rocket class="h-4 w-4" />
            <span>Rockets &amp; Launches</span>
          </RouterLink>

          <RouterLink
            to="/starlink"
            class="flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors duration-200"
            :class="{
              'bg-blue-100 text-blue-700': route.name === 'starlink',
              'text-gray-600 hover:text-gray-900 hover:bg-gray-100': route.name !== 'starlink'
            }"
          >
            <Satellite class="h-4 w-4" />
            <span>Starlink</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </nav>
</template>