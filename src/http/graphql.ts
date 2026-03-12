import { HttpClient } from './client';
import { RequestConfig, ResponseData } from '../types';
import { logger } from '../utils/logger';

export interface GraphQLRequest {
  query: string;
  variables?: Record<string, any>;
  operationName?: string;
}

export interface GraphQLError {
  message: string;
  locations?: Array<{ line: number; column: number }>;
  path?: string[];
  extensions?: Record<string, any>;
}

export interface GraphQLResponse {
  data?: any;
  errors?: GraphQLError[];
}

export class GraphQLAdapter {
  constructor(private httpClient: HttpClient) {}

  async execute(config: RequestConfig, timeout?: number): Promise<ResponseData> {
    if (!config.graphql) {
      throw new Error('GraphQL configuration is required');
    }

    const graphqlRequest: GraphQLRequest = {
      query: config.graphql.query,
      variables: config.graphql.variables
    };

    const graphqlConfig: RequestConfig = {
      ...config,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...config.headers
      },
      body: graphqlRequest
    };

    const response = await this.httpClient.request(graphqlConfig, timeout);
    
    if (response.data?.errors) {
      logger.warn('GraphQL errors:', response.data.errors);
    }

    return response;
  }

  static createQuery(
    query: string,
    variables?: Record<string, any>
  ): { graphql: GraphQLRequest } {
    return {
      graphql: { query, variables }
    };
  }

  static createMutation(
    mutation: string,
    variables?: Record<string, any>
  ): { graphql: GraphQLRequest } {
    return {
      graphql: { query: mutation, variables }
    };
  }
}
