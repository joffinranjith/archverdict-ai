import { describe, it, expect, vi, afterEach } from 'vitest';
import { LRUCache, generateCacheKey } from '@/lib/engine/cache';

describe('LRUCache', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('stores and retrieves values and tracks hit/miss stats', () => {
    const cache = new LRUCache<string>(10, 60_000);

    expect(cache.get('missing')).toBeUndefined();
    cache.set('k1', 'v1');
    expect(cache.get('k1')).toBe('v1');

    const stats = cache.getStats();
    expect(stats.hits).toBe(1);
    expect(stats.misses).toBe(1);
    expect(stats.hitRate).toBe(0.5);
  });

  it('evicts the least recently used item when capacity is exceeded', () => {
    const cache = new LRUCache<string>(2, 60_000);
    cache.set('a', '1');
    cache.set('b', '2');

    // Access 'a' so 'b' becomes LRU
    expect(cache.get('a')).toBe('1');

    // Insert 'c' -> should evict 'b'
    cache.set('c', '3');
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe('1');
    expect(cache.get('c')).toBe('3');
  });

  it('expires entries after TTL', () => {
    vi.useFakeTimers();
    const cache = new LRUCache<string>(10, 5_000);
    cache.set('temp', 'data');
    expect(cache.get('temp')).toBe('data');

    vi.advanceTimersByTime(6_000);
    expect(cache.get('temp')).toBeUndefined();
  });

  it('generates deterministic normalized cache keys', () => {
    const k1 = generateCacheKey({ role: 'CTO', query: 'Build API' });
    const k2 = generateCacheKey({ query: 'build api', role: 'cto ' });
    expect(k1).toBe(k2);
  });
});
