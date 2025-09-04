import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { DashboardData, ApiError } from '@/types/api';
import { apiService } from '@/services/api';

export const useDashboardStore = defineStore('dashboard', () => {
  // State
  const data = ref<DashboardData | null>(null);
  const loading = ref(false);
  const error = ref<ApiError | null>(null);

  // Getters
  const hasData = computed(() => data.value !== null);
  const isLoading = computed(() => loading.value);
  const hasError = computed(() => error.value !== null);

  // Actions
  const fetchDashboardData = async () => {
    loading.value = true;
    error.value = null;

    try {
      const result = await apiService.getDashboardData();
      data.value = result;
    } catch (err) {
      error.value = err as ApiError;
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      loading.value = false;
    }
  };

  const clearError = () => {
    error.value = null;
  };

  const reset = () => {
    data.value = null;
    loading.value = false;
    error.value = null;
  };

  return {
    data,
    loading,
    error,
    hasData,
    isLoading,
    hasError,
    fetchDashboardData,
    clearError,
    reset,
  };
});