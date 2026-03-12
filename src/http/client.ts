import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';
import { RequestConfig, ResponseData } from '../types';
import { logger } from '../utils/logger';

export class HttpClient {
  private client: AxiosInstance;
  private defaultTimeout: number;

  constructor(defaultTimeout: number = 30000) {
    this.defaultTimeout = defaultTimeout;
    this.client = axios.create({
      timeout: defaultTimeout,
      maxRedirects: 5,
      validateStatus: () => true
    });

    this.client.interceptors.request.use(
      (config) => {
        config.metadata = { startTime: Date.now() };
        logger.debug(`Request: ${config.method?.toUpperCase()} ${config.url}`);
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => {
        const duration = Date.now() - ((response.config.metadata as any)?.startTime || Date.now());
        logger.debug(`Response: ${response.status} (${duration}ms)`);
        return response;
      },
      (error) => {
        logger.error(`Request failed: ${error.message}`);
        return Promise.reject(error);
      }
    );
  }

  async request(config: RequestConfig, timeout?: number): Promise<ResponseData> {
    const axiosConfig: AxiosRequestConfig = {
      method: config.method as Method,
      url: config.url,
      headers: config.headers,
      params: config.params,
      data: config.body,
      timeout: timeout ?? config.timeout ?? this.defaultTimeout
    };

    const startTime = Date.now();
    let response: AxiosResponse;

    try {
      response = await this.client.request(axiosConfig);
    } catch (error: any) {
      const endTime = Date.now();
      if (error.response) {
        return this.transformResponse(error.response, endTime - startTime);
      }
      throw error;
    }

    const endTime = Date.now();
    return this.transformResponse(response, endTime - startTime);
  }

  private transformResponse(response: AxiosResponse, responseTime: number): ResponseData {
    return {
      status: response.status,
      statusText: response.statusText,
      headers: this.headersToObject(response.headers),
      data: response.data,
      responseTime
    };
  }

  private headersToObject(headers: any): Record<string, string> {
    const result: Record<string, string> = {};
    if (headers && typeof headers === 'object') {
      for (const [key, value] of Object.entries(headers)) {
        result[key] = String(value);
      }
    }
    return result;
  }

  setDefaultHeader(key: string, value: string): void {
    this.client.defaults.headers.common[key] = value;
  }

  setBaseUrl(baseUrl: string): void {
    this.client.defaults.baseURL = baseUrl;
  }
}
