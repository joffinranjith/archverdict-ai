/**
 * @fileoverview LRU Cache with TTL — Performance layer for ArchVerdict AI.
 * Provides in-memory caching with time-based expiration, eviction tracking,
 * and hit/miss metrics for observability.
 * @module lib/engine/cache
 */

import type { CacheStats } from '@/types/assistant';

/** Default maximum cache entries */
const DEFAULT_MAX_SIZE = 100;

/** Default TTL in milliseconds (10 minutes) */
const DEFAULT_TTL_MS = 10 * 60 * 1000;

/** Internal cache entry with metadata */
interface CacheEntry<T> {
  value: T;
  createdAt: number;
  lastAccessedAt: number;
}

/**
 * LRU (Least Recently Used) cache with TTL expiration.
 * Thread-safe for single-threaded Node.js runtime.
 *
 * @template T - Type of cached values
 *
 * @example
 * ```ts
 * const cache = new LRUCache<string>(50, 5 * 60 * 1000);
 * cache.set('key', 'value');
 * const result = cache.get('key'); // 'value' | undefined
 * ```
 */
export class LRUCache<T> {
  private readonly cache: Map<string, CacheEntry<T>>;
  private readonly maxSize: number;
  private readonly ttlMs: number;
  private hitCount: number;
  private missCount: number;

  /**
   * Creates a new LRU cache instance.
   * @param maxSize - Maximum number of entries (default: 100)
   * @param ttlMs - Time-to-live in milliseconds (default: 10 minutes)
   */
  constructor(maxSize: number = DEFAULT_MAX_SIZE, ttlMs: number = DEFAULT_TTL_MS) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttlMs = ttlMs;
    this.hitCount = 0;
    this.missCount = 0;
  }

  /**
   * Retrieves a value from the cache.
   * Returns undefined if the key doesn't exist or has expired.
   * Updates access time on hit for LRU ordering.
   *
   * @param key - Cache key
   * @returns Cached value or undefined
   */
  get(key: string): T | undefined {
    const entry = this.cache.get(key);

    if (!entry) {
      this.missCount++;
      return undefined;
    }

    // Check TTL expiration
    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.cache.delete(key);
      this.missCount++;
      return undefined;
    }

    // Move to end (most recently used) by re-inserting
    this.cache.delete(key);
    entry.lastAccessedAt = Date.now();
    this.cache.set(key, entry);
    this.hitCount++;

    return entry.value;
  }

  /**
   * Stores a value in the cache.
   * Evicts the least recently used entry if at capacity.
   *
   * @param key - Cache key
   * @param value - Value to cache
   */
  set(key: string, value: T): void {
    // Delete existing entry to refresh position
    if (this.cache.has(key)) {
      this.cache.delete(key);
    }

    // Evict LRU entry if at capacity
    if (this.cache.size >= this.maxSize) {
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }

    const now = Date.now();
    this.cache.set(key, {
      value,
      createdAt: now,
      lastAccessedAt: now,
    });
  }

  /**
   * Checks if a key exists and hasn't expired.
   * @param key - Cache key
   * @returns True if the key exists and is valid
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;
    if (Date.now() - entry.createdAt > this.ttlMs) {
      this.cache.delete(key);
      return false;
    }
    return true;
  }

  /**
   * Removes a specific entry from the cache.
   * @param key - Cache key to remove
   * @returns True if the entry was found and removed
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clears all entries and resets metrics.
   */
  clear(): void {
    this.cache.clear();
    this.hitCount = 0;
    this.missCount = 0;
  }

  /**
   * Returns current cache size (excluding expired entries).
   * @returns Number of valid entries
   */
  get size(): number {
    this.evictExpired();
    return this.cache.size;
  }

  /**
   * Returns cache statistics for observability.
   * @returns Cache stats including hit/miss rates
   */
  getStats(): CacheStats {
    this.evictExpired();
    const total = this.hitCount + this.missCount;
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      hits: this.hitCount,
      misses: this.missCount,
      hitRate: total > 0 ? Math.round((this.hitCount / total) * 1000) / 1000 : 0,
    };
  }

  /**
   * Removes all expired entries from the cache.
   * Called lazily on size checks and stats retrieval.
   */
  private evictExpired(): void {
    const now = Date.now();
    this.cache.forEach((entry, key) => {
      if (now - entry.createdAt > this.ttlMs) {
        this.cache.delete(key);
      }
    });
  }
}

/**
 * Generates a normalized cache key from query components.
 * Creates a deterministic hash-like key for consistent cache lookups.
 *
 * @param components - Object with key-value pairs to hash
 * @returns Normalized cache key string
 */
export function generateCacheKey(components: Record<string, string | number>): string {
  const sorted = Object.entries(components)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}:${String(v).toLowerCase().trim()}`)
    .join('|');

  // Simple string hash for compact keys
  let hash = 0;
  for (let i = 0; i < sorted.length; i++) {
    const char = sorted.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }

  return `av_${Math.abs(hash).toString(36)}`;
}

/** Singleton cache instance for the assistant pipeline */
export const assistantCache = new LRUCache<string>(DEFAULT_MAX_SIZE, DEFAULT_TTL_MS);
