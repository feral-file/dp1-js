import { describe, it, expect } from 'vitest';
import { PlaylistSchema, ChannelSchema } from '../src/schema';

describe('Schema Validation Functions', () => {
  describe('PlaylistSchema validation', () => {
    const basePlaylist = {
      dpVersion: '1.0.0',
      id: '550e8400-e29b-41d4-a716-446655440000',
      slug: 'test-playlist',
      title: 'Test Playlist',
      created: '2025-01-01T00:00:00Z',
      items: [
        {
          id: '550e8400-e29b-41d4-a716-446655440001',
          title: 'Test Item',
          source: 'https://example.com/test',
          duration: 300,
          license: 'open' as const,
          created: '2025-01-01T00:00:00.001Z',
        },
      ],
      signature: 'ed25519:0x' + 'a'.repeat(128),
    };

    describe('items validation', () => {
      it('should reject empty items array when dynamicQueries missing', () => {
        const playlist = { ...basePlaylist, items: [] };
        const result = PlaylistSchema.safeParse(playlist);

        expect(result.success).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some(i =>
              i.message.includes('Playlist must have either items or dynamicQueries')
            )
          ).toBe(true);
        }
      });

      it('should allow empty items when dynamicQueries provided', () => {
        const playlist = {
          ...basePlaylist,
          items: [],
          dynamicQueries: [{ endpoint: 'https://example.com/query', params: { q: 'latest' } }],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });

      it('should allow omitted items when dynamicQueries provided', () => {
        const playlist = {
          ...basePlaylist,
          dynamicQueries: [{ endpoint: 'https://example.com/query', params: { q: 'latest' } }],
        };

        delete (playlist as any).items;

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });

      it('should accept playlist with at least one item', () => {
        const result = PlaylistSchema.safeParse(basePlaylist);
        expect(result.success).toBe(true);
      });
    });

    describe('provenance validation', () => {
      const validOnChainProvenance = {
        type: 'onChain' as const,
        contract: {
          chain: 'evm' as const,
          standard: 'erc721' as const,
          address: '0x1234567890abcdef',
          tokenId: '42',
        },
      };

      const validSeriesRegistryProvenance = {
        type: 'seriesRegistry' as const,
        contract: {
          chain: 'tezos' as const,
          standard: 'fa2' as const,
          address: 'KT1ABC123',
          seriesId: 1,
        },
      };

      const validOffChainURIProvenance = {
        type: 'offChainURI' as const,
        dependencies: [
          {
            chain: 'evm' as const,
            uri: 'https://example.com/metadata',
          },
        ],
      };

      it('should require contract when provenance type is onChain', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'onChain' as const,
                // contract is missing
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues.some(i => i.message.includes('contract is required'))).toBe(
            true
          );
        }
      });

      it('should require contract when provenance type is seriesRegistry', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'seriesRegistry' as const,
                // contract is missing
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues.some(i => i.message.includes('contract is required'))).toBe(
            true
          );
        }
      });

      it('should reject contract when provenance type is offChainURI', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'offChainURI' as const,
                contract: {
                  chain: 'evm' as const,
                  address: '0x1234567890abcdef',
                },
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(result.error.issues.some(i => i.message.includes('contract is not allowed'))).toBe(
            true
          );
        }
      });

      it('should accept valid onChain provenance with contract', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: validOnChainProvenance,
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });

      it('should require address for onChain provenance', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'onChain' as const,
                contract: {
                  chain: 'evm' as const,
                  // address missing
                  tokenId: '42',
                },
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some(i =>
              i.message.includes(
                'contract.address is required for onChain or seriesRegistry provenance'
              )
            )
          ).toBe(true);
        }
      });

      it('should require tokenId for onChain provenance', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'onChain' as const,
                contract: {
                  chain: 'evm' as const,
                  address: '0x1234567890abcdef',
                  // tokenId missing
                },
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some(i =>
              i.message.includes('contract.tokenId is required when provenance type is onChain')
            )
          ).toBe(true);
        }
      });

      it('should accept valid seriesRegistry provenance with contract', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: validSeriesRegistryProvenance,
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });

      it('should require address for seriesRegistry provenance', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'seriesRegistry' as const,
                contract: {
                  chain: 'tezos' as const,
                  // address missing
                  seriesId: 1,
                },
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some(i =>
              i.message.includes(
                'contract.address is required for onChain or seriesRegistry provenance'
              )
            )
          ).toBe(true);
        }
      });

      it('should require seriesId for seriesRegistry provenance', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: {
                type: 'seriesRegistry' as const,
                contract: {
                  chain: 'tezos' as const,
                  address: 'KT1ABC123',
                  // seriesId missing
                },
              },
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(false);
        if (!result.success) {
          expect(
            result.error.issues.some(i =>
              i.message.includes(
                'contract.seriesId is required when provenance type is seriesRegistry'
              )
            )
          ).toBe(true);
        }
      });

      it('should accept valid offChainURI provenance without contract', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              provenance: validOffChainURIProvenance,
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });

      it('should accept playlist items without provenance', () => {
        const playlist = {
          ...basePlaylist,
          items: [
            {
              ...basePlaylist.items[0],
              // no provenance field
            },
          ],
        };

        const result = PlaylistSchema.safeParse(playlist);
        expect(result.success).toBe(true);
      });
    });
  });

  describe('ChannelSchema validation', () => {
    const baseChannel = {
      id: '550e8400-e29b-41d4-a716-446655440100',
      slug: 'test-channel',
      title: 'Test Channel',
      playlists: ['https://example.com/playlists/one'],
      created: '2025-01-01T00:00:00Z',
      signature: 'ed25519:0x' + 'b'.repeat(128),
    };

    it('should accept a valid channel', () => {
      const result = ChannelSchema.safeParse(baseChannel);
      expect(result.success).toBe(true);
    });

    it('should reject invalid playlist URLs', () => {
      const channel = { ...baseChannel, playlists: ['not-a-url'] };
      const result = ChannelSchema.safeParse(channel);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some(i => i.path.join('.') === 'playlists.0')).toBe(true);
      }
    });

    it('should accept additional curator metadata', () => {
      const channel = {
        ...baseChannel,
        curator: 'Lead Curator',
        curators: [{ name: 'Alice Curator', url: 'https://example.com/alice' }],
        publisher: { name: 'Feral File', url: 'https://feralfile.com' },
        coverImage: 'https://example.com/cover.png',
      };

      const result = ChannelSchema.safeParse(channel);
      expect(result.success).toBe(true);
    });

    it('should reject missing created timestamp', () => {
      const { created, ...rest } = baseChannel;
      const result = ChannelSchema.safeParse(rest);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.some(i => i.path.join('.') === 'created')).toBe(true);
      }
    });
  });
});
