/**
 * Simple LRU Cache for performance optimization
 */

interface CacheEntry<T> {
  value: T;
  timestamp: number;
  accessCount: number;
}

interface CacheOptions {
  maxSize?: number;
  ttl?: number; // Time to live in milliseconds
}

export class LRUCache<T> {
  private cache: Map<string, CacheEntry<T>>;
  private maxSize: number;
  private ttl: number;

  constructor(options: CacheOptions = {}) {
    this.cache = new Map();
    this.maxSize = options.maxSize || 100;
    this.ttl = options.ttl || 5 * 60 * 1000; // 5 minutes default
  }

  get(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    // Check if expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return undefined;
    }

    // Update access count and move to end (most recently used)
    entry.accessCount++;
    this.cache.delete(key);
    this.cache.set(key, entry);

    return entry.value;
  }

  set(key: string, value: T): void {
    // Remove if already exists
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // Remove oldest if at capacity
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey) {
        this.cache.delete(firstKey);
      }
    }

    this.cache.set(key, {
      value,
      timestamp: Date.now(),
      accessCount: 1,
    });
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    // Check if expired
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }

  // Get cache statistics
  getStats(): { size: number; hitRate: number } {
    let totalAccesses = 0;
    this.cache.forEach((entry) => {
      totalAccesses += entry.accessCount;
    });
    return {
      size: this.cache.size,
      hitRate: this.cache.size > 0 ? totalAccesses / this.cache.size : 0,
    };
  }
}

// Singleton cache instances
export const searchCache = new LRUCache<any[]>({
  maxSize: 50,
  ttl: 2 * 60 * 1000, // 2 minutes for search results
});

export const itemCache = new LRUCache<any>({
  maxSize: 200,
  ttl: 10 * 60 * 1000, // 10 minutes for items
});

export const graphCache = new LRUCache<any>({
  maxSize: 10,
  ttl: 5 * 60 * 1000, // 5 minutes for graph data
});
