import { describe, it, expect, vi } from 'vitest';
import { parseChannel } from '../src/channel';
import { ChannelSchema } from '../src/schema';

const baseChannel = {
  id: 'b9588e26-5e2c-4f3a-97a1-1ddffa6d7dcf',
  slug: 'digital-art',
  title: 'Digital Art Channel',
  playlists: ['https://example.com/playlists/alpha'],
  created: '2025-01-01T00:00:00Z',
  signature: 'ed25519:0x' + 'c'.repeat(128),
};

describe('parseChannel', () => {
  it('returns validated channel for valid input', () => {
    const result = parseChannel(baseChannel);

    expect(result.error).toBeUndefined();
    expect(result.channel).toBeDefined();
    expect(result.channel?.slug).toBe('digital-art');
  });

  it('returns invalid_json error for null input', () => {
    const result = parseChannel(null);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Input must be a valid JSON object');
  });

  it('returns validation errors with field details', () => {
    const result = parseChannel({
      ...baseChannel,
      playlists: ['not-a-valid-url'],
    });

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details?.some(detail => detail.path === 'playlists.0')).toBe(true);
  });

  it('handles array input as validation error', () => {
    const result = parseChannel([]);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.message).toContain('Invalid channel data');
  });

  it('rejects missing created timestamp', () => {
    const { created, ...rest } = baseChannel;

    const result = parseChannel(rest);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('validation_error');
    expect(result.error?.details?.some(detail => detail.path === 'created')).toBe(true);
  });

  it('handles unexpected errors gracefully', () => {
    // Mock ChannelSchema.parse to throw a non-Zod error
    const mockParse = vi.spyOn(ChannelSchema, 'parse').mockImplementation(() => {
      throw new Error('Unexpected error');
    });

    const result = parseChannel(baseChannel);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Unexpected error');

    mockParse.mockRestore();
  });

  it('handles non-Error exceptions gracefully', () => {
    // Mock ChannelSchema.parse to throw a non-Error value
    const mockParse = vi.spyOn(ChannelSchema, 'parse').mockImplementation(() => {
      throw 'Not an Error object';
    });

    const result = parseChannel(baseChannel);

    expect(result.error).toBeDefined();
    expect(result.error?.type).toBe('invalid_json');
    expect(result.error?.message).toBe('Unknown parsing error');

    mockParse.mockRestore();
  });
});
