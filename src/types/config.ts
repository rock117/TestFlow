import { DataSourceConfig, PluginConfig, LogLevel, EnvironmentConfig } from './index';

export interface TestFlowConfig {
  version: string;
  environment: string;
  environments: EnvironmentConfig[];
  dataSources: DataSourceConfig[];
  plugins: PluginConfig[];
  logging: {
    level: LogLevel;
    file?: string;
    console: boolean;
  };
  execution: {
    timeout: number;
    retryCount: number;
    parallelWorkers: number;
    stopOnFailure: boolean;
  };
  reporting: {
    outputDir: string;
    title: string;
    formats: ('html' | 'json' | 'junit')[];
  };
}

export interface LoadedConfig {
  env: Record<string, string | undefined>;
  config: TestFlowConfig;
  activeEnvironment: EnvironmentConfig;
}
