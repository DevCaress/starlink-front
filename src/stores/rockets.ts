import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { Rocket, Launch, ApiError, RocketQueryParams, LaunchQueryParams } from '@/types/api';
import { apiService } from '@/services/api';

export const useRocketsStore = defineStore('rockets', () => {
  // State
  const rockets = ref<Rocket[]>([]);
  const launches = ref<Launch[]>([]);
  const selectedRocket = ref<Rocket | null>(null);
  const loading = ref(false);
  const error = ref<ApiError | null>(null);
  
  const filters = ref({
    active: undefined as boolean | undefined,
    sortBy: 'name' as keyof Rocket,
    sortOrder: 'asc' as 'asc' | 'desc',
    searchTerm: '',
  });

  const launchFilters = ref({
    success: undefined as boolean | undefined,
    upcoming: undefined as boolean | undefined,
    year: undefined as number | undefined,
    sortBy: 'date_utc' as keyof Launch,
    sortOrder: 'desc' as 'asc' | 'desc',
    searchTerm: '',
  });

  // Getters
  const filteredRockets = computed(() => {
    const rocketsArray = Array.isArray(rockets.value) ? rockets.value : [];
    let filtered = [...rocketsArray];

    if (filters.value.active !== undefined) {
      filtered = filtered.filter(rocket => rocket.active === filters.value.active);
    }

    if (filters.value.searchTerm) {
      const term = filters.value.searchTerm.toLowerCase();
      filtered = filtered.filter(rocket => 
        rocket.name.toLowerCase().includes(term) ||
        rocket.company.toLowerCase().includes(term) ||
        rocket.country.toLowerCase().includes(term)
      );
    }

    filtered.sort((a, b) => {
      const aValue = a[filters.value.sortBy];
      const bValue = b[filters.value.sortBy];
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return filters.value.sortOrder === 'asc' ? comparison : -comparison;
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        const comparison = aValue - bValue;
        return filters.value.sortOrder === 'asc' ? comparison : -comparison;
      }
      
      return 0;
    });

    return filtered;
  });

  const filteredLaunches = computed(() => {
    const launchesArray = Array.isArray(launches.value) ? launches.value : [];
    let filtered = [...launchesArray];

    if (launchFilters.value.success !== undefined) {
      filtered = filtered.filter(launch => launch.success === launchFilters.value.success);
    }

    if (launchFilters.value.upcoming !== undefined) {
      filtered = filtered.filter(launch => launch.upcoming === launchFilters.value.upcoming);
    }

    if (launchFilters.value.year !== undefined) {
      filtered = filtered.filter(launch => {
        const launchYear = new Date(launch.date_utc).getFullYear();
        return launchYear === launchFilters.value.year;
      });
    }

    if (launchFilters.value.searchTerm) {
      const term = launchFilters.value.searchTerm.toLowerCase();
      filtered = filtered.filter(launch => 
        launch.name.toLowerCase().includes(term) ||
        (launch.details && launch.details.toLowerCase().includes(term))
      );
    }

    filtered.sort((a, b) => {
      const aValue = a[launchFilters.value.sortBy];
      const bValue = b[launchFilters.value.sortBy];
      
      if (launchFilters.value.sortBy === 'date_utc') {
        const aDate = new Date(aValue as string).getTime();
        const bDate = new Date(bValue as string).getTime();
        const comparison = aDate - bDate;
        return launchFilters.value.sortOrder === 'asc' ? comparison : -comparison;
      }
      
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue);
        return launchFilters.value.sortOrder === 'asc' ? comparison : -comparison;
      }
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        const comparison = aValue - bValue;
        return launchFilters.value.sortOrder === 'asc' ? comparison : -comparison;
      }
      
      return 0;
    });

    return filtered;
  });

  const isLoading = computed(() => loading.value);
  const hasError = computed(() => error.value !== null);

  // Actions
  const fetchRockets = async (params?: RocketQueryParams) => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getRockets(params);
      rockets.value = Array.isArray(result) ? result : [];
    } catch (err) {
      error.value = err as ApiError;
      rockets.value = []; // Ensure rockets.value is always an array
      console.error('Failed to fetch rockets:', err);
    } finally {
      loading.value = false;
    }
  };

  const fetchLaunches = async (params?: LaunchQueryParams) => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getLaunches(params);
      launches.value = Array.isArray(result) ? result : [];
    } catch (err) {
      error.value = err as ApiError;
      launches.value = []; // Ensure launches.value is always an array
      console.error('Failed to fetch launches:', err);
    } finally {
      loading.value = false;
    }
  };

  const fetchRocket = async (id: string) => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getRocket(id);
      selectedRocket.value = result;
    } catch (err) {
      error.value = err as ApiError;
      console.error('Failed to fetch rocket:', err);
    } finally {
      loading.value = false;
    }
  };

  const updateFilters = (newFilters: Partial<typeof filters.value>) => {
    filters.value = { ...filters.value, ...newFilters };
  };

  const updateLaunchFilters = (newFilters: Partial<typeof launchFilters.value>) => {
    launchFilters.value = { ...launchFilters.value, ...newFilters };
  };

  const clearError = () => {
    error.value = null;
  };

  const reset = () => {
    rockets.value = [];
    launches.value = [];
    selectedRocket.value = null;
    loading.value = false;
    error.value = null;
    filters.value = {
      active: undefined,
      sortBy: 'name',
      sortOrder: 'asc',
      searchTerm: '',
    };
    launchFilters.value = {
      success: undefined,
      upcoming: undefined,
      year: undefined,
      sortBy: 'date_utc',
      sortOrder: 'desc',
      searchTerm: '',
    };
  };

  return {
    rockets,
    launches,
    selectedRocket,
    loading,
    error,
    filters,
    launchFilters,
    filteredRockets,
    filteredLaunches,
    isLoading,
    hasError,
    fetchRockets,
    fetchLaunches,
    fetchRocket,
    updateFilters,
    updateLaunchFilters,
    clearError,
    reset,
  };
})