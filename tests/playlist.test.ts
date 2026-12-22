import { describe, it, expect, vi } from 'vitest';
import { parseDP1Playlist } from '../src/playlist';
import { PlaylistSchema } from '../src/schema';

describe('parseDP1Playlist', () => {
  it('should validate input by default', () => {
    const validInput = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'my-playlist-1234',
      dpVersion: '1.0.0',
      title: 'My Playlist',
      created: '2024-01-15T14:30:00.000Z',
      items: [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          source: 'https://example.com/art.html',
          duration: 300,
          license: 'open',
          created: '2024-01-15T14:30:00.001Z',
        },
      ],
      signature: 'ed25519:0x1234567890abcdef',
    };

    const result = parseDP1Playlist(validInput);

    expect(result.error).toBeUndefined();
    expect(result.playlist).toBeDefined();
  });

  it('should validate complete playlist', () => {
    const validPlaylist = {
      dpVersion: '1.0.0',
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'my-playlist-1234',
      title: 'My Playlist',
      created: '2024-01-15T14:30:00.000Z',
      items: [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          source: 'https://example.com/art.html',
          duration: 300,
          license: 'open',
          created: '2024-01-15T14:30:00.001Z',
        },
      ],
      signature: 'ed25519:0x1234567890abcdef',
    };

    const result = parseDP1Playlist(validPlaylist);

    expect(result.error).toBeUndefined();
    expect(result.playlist).toBeDefined();
  });

  it('should return an error for invalid input', () => {
    const invalidInput = {
      dpVersion: '1.0.0',
    };

    const result = parseDP1Playlist(invalidInput);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.message).toContain('title: Invalid input');
    expect(result.error?.details).toBeDefined();
    expect(result.error?.details?.[0].message).toContain('received undefined');
  });

  it('should return an error for null input', () => {
    const invalidInput = null;

    const result = parseDP1Playlist(invalidInput);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Input must be a valid JSON object');
  });

  it('should return an error for undefined input', () => {
    const result = parseDP1Playlist(undefined);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Input must be a valid JSON object');
  });

  it('should return an error for string input', () => {
    const result = parseDP1Playlist('not an object');

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Input must be a valid JSON object');
  });

  it('should return an error for number input', () => {
    const result = parseDP1Playlist(123);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
  });

  it('should return an error for array input', () => {
    const result = parseDP1Playlist([]);

    // Arrays are objects in JavaScript, so they pass the object check
    // but fail Zod validation
    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
  });

  it('should handle validation errors with detailed path information', () => {
    const invalidPlaylist = {
      dpVersion: '1.0.0',
      id: 'test-id',
      slug: 'test-slug',
      title: 'Test',
      items: [
        {
          id: 'item-1',
          source: 'invalid-url', // Invalid URL
          duration: -1, // Invalid duration
          license: 'open',
          created: '2024-01-01T00:00:00.000Z',
        },
      ],
    };

    const result = parseDP1Playlist(invalidPlaylist);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details).toBeDefined();
    expect(result.error?.details?.length).toBeGreaterThan(0);
  });

  it('should handle deeply nested validation errors', () => {
    const invalidPlaylist = {
      dpVersion: '1.0.0',
      id: 'test-id',
      slug: 'test-slug',
      title: 'Test',
      items: [
        {
          id: 'item-1',
          source: 'https://example.com/test',
          duration: 300,
          license: 'open',
          created: '2024-01-01T00:00:00.000Z',
          display: {
            scaling: 'invalid-scaling', // Invalid enum value
          },
        },
      ],
    };

    const result = parseDP1Playlist(invalidPlaylist);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details).toBeDefined();
    expect(result.error?.details?.some(d => d.path.includes('display'))).toBe(true);
  });

  it('should handle multiple validation errors', () => {
    const invalidPlaylist = {
      dpVersion: 'invalid-version',
      id: 'test-id',
      slug: '', // Empty slug
      title: '', // Empty title
      items: [], // Empty items array
    };

    const result = parseDP1Playlist(invalidPlaylist);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details).toBeDefined();
    expect(result.error?.details?.length).toBeGreaterThan(1);
  });

  it('should accept playlists that rely on dynamic queries', () => {
    const playlistWithQueries = {
      id: '123e4567-e89b-12d3-a456-426614174111',
      slug: 'dynamic-playlist',
      dpVersion: '1.0.0',
      title: 'Dynamic Playlist',
      created: '2024-01-15T14:30:00.000Z',
      dynamicQueries: [{ endpoint: 'https://example.com/dynamic', params: { limit: '10' } }],
      signature: 'ed25519:0x' + '1'.repeat(128),
    };

    const result = parseDP1Playlist(playlistWithQueries);

    expect(result.error).toBeUndefined();
    expect(result.playlist?.dynamicQueries).toHaveLength(1);
  });

  it('should accept playlists with dynamic queries when items field omitted', () => {
    const playlistWithQueriesOnly = {
      id: '123e4567-e89b-12d3-a456-426614174112',
      slug: 'dynamic-playlist-no-items',
      dpVersion: '1.0.0',
      title: 'Dynamic Playlist No Items',
      created: '2024-01-15T14:30:00.000Z',
      dynamicQueries: [{ endpoint: 'https://example.com/dynamic', params: { q: 'latest' } }],
      signature: 'ed25519:0x' + '2'.repeat(128),
    };

    const result = parseDP1Playlist(playlistWithQueriesOnly);

    expect(result.error).toBeUndefined();
    expect(result.playlist?.items).toBeUndefined();
    expect(result.playlist?.dynamicQueries?.[0].endpoint).toContain('example.com/dynamic');
  });

  it('should reject playlist with missing signature', () => {
    const validPlaylist = {
      dpVersion: '1.0.0',
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'test-playlist',
      title: 'Test Playlist',
      created: '2024-01-15T14:30:00.000Z',
      items: [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          source: 'https://example.com/art.html',
          duration: 300,
          license: 'open',
          created: '2024-01-15T14:30:00.001Z',
        },
      ],
    };

    const result = parseDP1Playlist(validPlaylist);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details?.some(d => d.path === 'signature')).toBe(true);
  });

  it('should reject playlist with invalid signature format', () => {
    const validPlaylist = {
      dpVersion: '1.0.0',
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'test-playlist',
      title: 'Test Playlist',
      created: '2024-01-15T14:30:00.000Z',
      items: [
        {
          id: '123e4567-e89b-12d3-a456-426614174001',
          source: 'https://example.com/art.html',
          duration: 300,
          license: 'open',
          created: '2024-01-15T14:30:00.001Z',
        },
      ],
      signature: 'invalid-signature-format',
    };

    const result = parseDP1Playlist(validPlaylist);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details?.some(d => d.path === 'signature')).toBe(true);
  });

  it('handles unexpected errors gracefully', () => {
    // Mock PlaylistSchema.parse to throw a non-Zod error
    const mockParse = vi.spyOn(PlaylistSchema, 'parse').mockImplementation(() => {
      throw new Error('Unexpected error');
    });

    const result = parseDP1Playlist({
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'test',
      dpVersion: '1.0.0',
      title: 'Test',
      created: '2024-01-01T00:00:00.000Z',
      items: [],
    });

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Unexpected error');

    mockParse.mockRestore();
  });

  it('handles non-Error exceptions gracefully', () => {
    // Mock PlaylistSchema.parse to throw a non-Error value
    const mockParse = vi.spyOn(PlaylistSchema, 'parse').mockImplementation(() => {
      throw 'Not an Error object';
    });

    const result = parseDP1Playlist({
      id: '123e4567-e89b-12d3-a456-426614174000',
      slug: 'test',
      dpVersion: '1.0.0',
      title: 'Test',
      created: '2024-01-01T00:00:00.000Z',
      items: [],
    });

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Unknown parsing error');

    mockParse.mockRestore();
  });
});
