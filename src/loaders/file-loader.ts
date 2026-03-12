import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { glob } from 'glob';
import { BaseLoader } from './base';
import { TestCase, TestSuite } from '../types';
import { logger } from '../utils/logger';

export interface FileLoaderOptions {
  encoding?: BufferEncoding;
  watchForChanges?: boolean;
}

export class FileLoader extends BaseLoader {
  readonly name = 'file';
  readonly type = 'file';

  private encoding: BufferEncoding;
  private cache: Map<string, any> = new Map();

  constructor(options: FileLoaderOptions = {}) {
    super();
    this.encoding = options.encoding ?? 'utf-8';
  }

  async load(source: string): Promise<TestCase[] | TestSuite[] | Record<string, any>> {
    const absolutePath = this.resolvePath(source);
    
    if (this.cache.has(absolutePath)) {
      return this.cache.get(absolutePath);
    }

    const content = await this.readFile(absolutePath);
    const data = this.parseContent(content, absolutePath);
    
    this.cache.set(absolutePath, data);
    return data;
  }

  async loadDirectory(dirPath: string, pattern: string = '**/*.{yaml,yml,json}'): Promise<TestSuite[]> {
    const absoluteDir = this.resolvePath(dirPath);
    const files = await glob(pattern, { cwd: absoluteDir, absolute: true });
    
    const suites: TestSuite[] = [];
    
    for (const file of files) {
      try {
        const data = await this.load(file);
        if (this.isTestSuites([data])) {
          suites.push(data as TestSuite);
        } else if (Array.isArray(data) && this.isTestCases(data)) {
          suites.push({
            id: path.basename(file, path.extname(file)),
            name: path.basename(file, path.extname(file)),
            tests: data
          });
        }
      } catch (error) {
        logger.warn(`Failed to load test file ${file}: ${error}`);
      }
    }

    return suites;
  }

  private async readFile(filePath: string): Promise<string> {
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found: ${filePath}`);
    }
    return fs.promises.readFile(filePath, this.encoding);
  }

  private parseContent(content: string, filePath: string): any {
    const ext = path.extname(filePath).toLowerCase();

    switch (ext) {
      case '.yaml':
      case '.yml':
        return yaml.load(content);
      case '.json':
        return JSON.parse(content);
      case '.csv':
        return this.parseCSV(content);
      default:
        try {
          return JSON.parse(content);
        } catch {
          return yaml.load(content);
        }
    }
  }

  private parseCSV(content: string): Record<string, any>[] {
    const lines = content.trim().split('\n');
    if (lines.length === 0) return [];

    const headers = this.parseCSVLine(lines[0]);
    const results: Record<string, any>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCSVLine(lines[i]);
      const row: Record<string, any> = {};
      headers.forEach((header, index) => {
        row[header] = values[index] ?? '';
      });
      results.push(row);
    }

    return results;
  }

  private parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  private resolvePath(filePath: string): string {
    if (path.isAbsolute(filePath)) {
      return filePath;
    }
    return path.resolve(process.cwd(), filePath);
  }

  clearCache(): void {
    this.cache.clear();
  }
}
