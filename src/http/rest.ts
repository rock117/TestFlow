import { HttpClient } from './client';
import { RequestConfig, ResponseData } from '../types';

export class RestAdapter {
  constructor(private httpClient: HttpClient) {}

  async execute(config: RequestConfig, timeout?: number): Promise<ResponseData> {
    return this.httpClient.request(config, timeout);
  }
}
