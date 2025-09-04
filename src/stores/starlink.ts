import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { StarlinkSatellite, ApiError, StarlinkQueryParams } from '@/types/api';
import { apiService } from '@/services/api';

export const useStarlinkStore = defineStore('starlink', () => {
  // State
  const satellites = ref<StarlinkSatellite[]>([]);
  const selectedSatellite = ref<StarlinkSatellite | null>(null);
  const loading = ref(false);
  const error = ref<ApiError | null>(null);
  
  const filters = ref({
    version: undefined as string | undefined,
    sortBy: 'spaceTrack.OBJECT_NAME' as string,
    sortOrder: 'asc' as 'asc' | 'desc',
    searchTerm: '',
    minHeight: undefined as number | undefined,
    maxHeight: undefined as number | undefined,
  });

  // Getters
  const filteredSatellites = computed(() => {
    let filtered = [...(Array.isArray(satellites.value) ? satellites.value : [])];

    if (filters.value.version) {
      filtered = filtered.filter(satellite => satellite.version === filters.value.version);
    }

    if (filters.value.minHeight !== undefined) {
      filtered = filtered.filter(satellite => 
        satellite.height_km !== null && satellite.height_km >= filters.value.minHeight!
      );
    }
    if (filters.value.maxHeight !== undefined) {
      filtered = filtered.filter(satellite => 
        satellite.height_km !== null && satellite.height_km <= filters.value.maxHeight!
      );
    }

    if (filters.value.searchTerm) {
      const term = filters.value.searchTerm.toLowerCase();
      filtered = filtered.filter(satellite => 
        satellite.spaceTrack.OBJECT_NAME.toLowerCase().includes(term) ||
        satellite.version.toLowerCase().includes(term) ||
        satellite.id.toLowerCase().includes(term)
      );
    }

    filtered.sort((a, b) => {
      let aValue: any;
      let bValue: any;

      if (filters.value.sortBy.includes('.')) {
        const keys = filters.value.sortBy.split('.');
        aValue = keys.reduce((obj, key) => obj?.[key], a);
        bValue = keys.reduce((obj, key) => obj?.[key], b);
      } else {
        aValue = (a as any)[filters.value.sortBy];
        bValue = (b as any)[filters.value.sortBy];
      }
      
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

  const uniqueVersions = computed(() => {
    const satellitesArray = Array.isArray(satellites.value) ? satellites.value : [];
    const versions = new Set(satellitesArray.map(satellite => satellite.version));
    return Array.from(versions).sort();
  });

  const satelliteStats = computed(() => {
    const satellitesArray = Array.isArray(satellites.value) ? satellites.value : [];
    const stats = {
      total: satellitesArray.length,
      withPosition: satellitesArray.filter(s => s.latitude !== null && s.longitude !== null).length,
      withHeight: satellitesArray.filter(s => s.height_km !== null).length,
      byVersion: {} as Record<string, number>,
      averageHeight: 0,
      minHeight: Infinity,
      maxHeight: -Infinity,
    };

    satellitesArray.forEach(satellite => {
      stats.byVersion[satellite.version] = (stats.byVersion[satellite.version] || 0) + 1;
    });

    const heightValues = satellitesArray
      .filter(s => s.height_km !== null)
      .map(s => s.height_km!);
    
    if (heightValues.length > 0) {
      stats.averageHeight = heightValues.reduce((sum, height) => sum + height, 0) / heightValues.length;
      stats.minHeight = Math.min(...heightValues);
      stats.maxHeight = Math.max(...heightValues);
    }

    return stats;
  });

  const isLoading = computed(() => loading.value);
  const hasError = computed(() => error.value !== null);

  // Actions
  const fetchSatellites = async (params?: StarlinkQueryParams) => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getStarlinkSatellites(params);
      satellites.value = Array.isArray(result) ? result : [];
    } catch (err) {
      error.value = err as ApiError;
      satellites.value = [];
      console.error('Failed to fetch Starlink satellites:', err);
    } finally {
      loading.value = false;
    }
  };

  const fetchSatellite = async (id: string) => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getStarlinkSatellite(id);
      selectedSatellite.value = result;
    } catch (err) {
      error.value = err as ApiError;
      console.error('Failed to fetch satellite:', err);
    } finally {
      loading.value = false;
    }
  };

  const updateFilters = (newFilters: Partial<typeof filters.value>) => {
    filters.value = { ...filters.value, ...newFilters };
  };

  const clearError = () => {
    error.value = null;
  };

  const reset = () => {
    satellites.value = [];
    selectedSatellite.value = null;
    loading.value = false;
    error.value = null;
    filters.value = {
      version: undefined,
      sortBy: 'spaceTrack.OBJECT_NAME',
      sortOrder: 'asc',
      searchTerm: '',
      minHeight: undefined,
      maxHeight: undefined,
    };
  };

  return {
    satellites,
    selectedSatellite,
    loading,
    error,
    filters,
    filteredSatellites,
    uniqueVersions,
    satelliteStats,
    isLoading,
    hasError,
    fetchSatellites,
    fetchSatellite,
    updateFilters,
    clearError,
    reset,
  };
});