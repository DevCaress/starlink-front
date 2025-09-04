import axios, { type AxiosInstance, type AxiosResponse, type AxiosError } from 'axios';
import type {
  DashboardData,
  Rocket,
  Launch,
  StarlinkSatellite,
  ApiError,
  ApiResponse,
  LaunchQueryParams,
  RocketQueryParams,
  StarlinkQueryParams
} from '@/types/api';

class ApiService {
  private api: AxiosInstance;
  private baseURL = 'http://localhost:8000/api';

  constructor() {
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.api.interceptors.request.use(
      (config) => {
        console.log(`Making API request to: ${config.url}`);
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      (error: AxiosError) => {
        const apiError: ApiError = {
          message: error.message || 'An error occurred',
          status: error.response?.status || 500,
          details: error.response?.data,
        };

        if (error.response?.status === 404) {
          apiError.message = 'Resource not found';
        } else if (error.response?.status === 500) {
          apiError.message = 'Internal server error';
        } else if (error.code === 'ECONNREFUSED') {
          apiError.message = 'Unable to connect to server. Please ensure the backend is running.';
        }

        console.error('API Error:', apiError);
        return Promise.reject(apiError);
      }
    );
  }



  async getDashboardData(): Promise<DashboardData> {
    try {
      const response = await this.api.get<ApiResponse<DashboardData>>('/dashboard/');
      return response.data.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getRockets(params?: RocketQueryParams): Promise<Rocket[]> {
    try {
      const response = await this.api.get<ApiResponse<Rocket[]>>('/rockets/', { params });
      return response.data.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getRocket(id: string): Promise<Rocket> {
    try {
      const response = await this.api.get<Rocket>(`/rockets/${id}`);
      return response.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getLaunches(params?: LaunchQueryParams): Promise<Launch[]> {
    try {
      const response = await this.api.get<ApiResponse<Launch[]>>('/launches/', { params });
      return response.data.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getLaunch(id: string): Promise<Launch> {
    try {
      const response = await this.api.get<Launch>(`/launches/${id}`);
      return response.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getStarlinkSatellites(params?: StarlinkQueryParams): Promise<StarlinkSatellite[]> {
    try {
      const response = await this.api.get<ApiResponse<StarlinkSatellite[]>>('/starlink/', { params });
      return response.data.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async getStarlinkSatellite(id: string): Promise<StarlinkSatellite> {
    try {
      const response = await this.api.get<StarlinkSatellite>(`/starlink/${id}`);
      return response.data;
    } catch (error) {
      throw error as ApiError;
    }
  }

  async healthCheck(): Promise<{ status: string }> {
    try {
      const response = await this.api.get('/health');
      return response.data;
    } catch (error) {
      throw error as ApiError;
    }
  }
}

export const apiService = new ApiService();
export default apiService;