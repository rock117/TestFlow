import { HookType, HookContext } from '../types';

export interface Plugin {
  readonly name: string;
  readonly version?: string;
  
  initialize?(): Promise<void>;
  destroy?(): Promise<void>;
  
  beforeAll?(context: HookContext): Promise<void>;
  afterAll?(context: HookContext): Promise<void>;
  beforeSuite?(context: HookContext): Promise<void>;
  afterSuite?(context: HookContext): Promise<void>;
  beforeTest?(context: HookContext): Promise<void>;
  afterTest?(context: HookContext): Promise<void>;
}

export abstract class BasePlugin implements Plugin {
  abstract readonly name: string;
  readonly version?: string;
  
  async initialize(): Promise<void> {}
  async destroy(): Promise<void> {}
  
  async beforeAll(context: HookContext): Promise<void> {}
  async afterAll(context: HookContext): Promise<void> {}
  async beforeSuite(context: HookContext): Promise<void> {}
  async afterSuite(context: HookContext): Promise<void> {}
  async beforeTest(context: HookContext): Promise<void> {}
  async afterTest(context: HookContext): Promise<void> {}
}

export class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  private hooks: Map<HookType, Plugin[]> = new Map();

  constructor() {
    this.hooks.set('beforeAll', []);
    this.hooks.set('afterAll', []);
    this.hooks.set('beforeSuite', []);
    this.hooks.set('afterSuite', []);
    this.hooks.set('beforeTest', []);
    this.hooks.set('afterTest', []);
  }

  register(plugin: Plugin): void {
    this.plugins.set(plugin.name, plugin);
    
    if (plugin.beforeAll) this.hooks.get('beforeAll')!.push(plugin);
    if (plugin.afterAll) this.hooks.get('afterAll')!.push(plugin);
    if (plugin.beforeSuite) this.hooks.get('beforeSuite')!.push(plugin);
    if (plugin.afterSuite) this.hooks.get('afterSuite')!.push(plugin);
    if (plugin.beforeTest) this.hooks.get('beforeTest')!.push(plugin);
    if (plugin.afterTest) this.hooks.get('afterTest')!.push(plugin);
  }

  unregister(name: string): boolean {
    const plugin = this.plugins.get(name);
    if (!plugin) return false;
    
    this.plugins.delete(name);
    
    this.hooks.forEach(plugins => {
      const index = plugins.indexOf(plugin);
      if (index !== -1) {
        plugins.splice(index, 1);
      }
    });
    
    return true;
  }

  get(name: string): Plugin | undefined {
    return this.plugins.get(name);
  }

  has(name: string): boolean {
    return this.plugins.has(name);
  }

  list(): string[] {
    return Array.from(this.plugins.keys());
  }

  async initializeAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      if (plugin.initialize) {
        await plugin.initialize();
      }
    }
  }

  async destroyAll(): Promise<void> {
    for (const plugin of this.plugins.values()) {
      if (plugin.destroy) {
        await plugin.destroy();
      }
    }
  }

  async executeHook(type: HookType, context: HookContext): Promise<void> {
    const plugins = this.hooks.get(type) ?? [];
    
    for (const plugin of plugins) {
      try {
        switch (type) {
          case 'beforeAll':
            if (plugin.beforeAll) await plugin.beforeAll(context);
            break;
          case 'afterAll':
            if (plugin.afterAll) await plugin.afterAll(context);
            break;
          case 'beforeSuite':
            if (plugin.beforeSuite) await plugin.beforeSuite(context);
            break;
          case 'afterSuite':
            if (plugin.afterSuite) await plugin.afterSuite(context);
            break;
          case 'beforeTest':
            if (plugin.beforeTest) await plugin.beforeTest(context);
            break;
          case 'afterTest':
            if (plugin.afterTest) await plugin.afterTest(context);
            break;
        }
      } catch (error) {
        console.error(`Plugin "${plugin.name}" hook "${type}" failed:`, error);
      }
    }
  }
}
