// Main functions
export { parseDP1Playlist, type DP1PlaylistParseResult } from './playlist';
export { parseChannel, type ChannelParseResult } from './channel';
export {
  signDP1Playlist,
  verifyPlaylistSignature,
  signChannel,
  verifyChannelSignature,
} from './crypto';

// Core types
export {
  type Playlist,
  type PlaylistItem,
  type DisplayPrefs,
  type Provenance,
  type Repro,
  type Entity,
  type DynamicQuery,
  type Channel,
} from './types';

// Validation helpers (public, schema-agnostic API)
export {
  validateDpVersion,
  validateProvenance,
  validateDisplayPrefs,
  validateRepro,
  validatePlaylistItem,
  validateDynamicQuery,
  validateEntity,
  validateChannel,
  type ValidationResult,
  type ValidationIssue,
} from './validators';
