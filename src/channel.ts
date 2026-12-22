import { ChannelSchema } from './schema';
import { Channel } from './types';
import { z } from 'zod';

export type ChannelParseResult = {
  channel?: Channel;
  error?: {
    type: 'invalid_json' | 'validation_error';
    message: string;
    details?: Array<{
      path: string;
      message: string;
    }>;
  };
};

/**
 * Parse and validate channel data from unknown JSON input
 * Returns either the validated channel or detailed error information
 *
 * @param json - Unknown JSON data to parse
 * @returns Object with either channel or error
 *
 * @example
 * ```typescript
 * const result = parseChannel(jsonData);
 * if (result.error) {
 *   console.error(result.error.message);
 * } else {
 *   console.log(result.channel);
 * }
 * ```
 */
export function parseChannel(json: unknown): ChannelParseResult {
  // Validate that input is an object
  if (!json || typeof json !== 'object') {
    return {
      error: {
        type: 'invalid_json',
        message: 'Input must be a valid JSON object',
      },
    };
  }

  try {
    const result = ChannelSchema.parse(json);

    return { channel: result };
  } catch (error) {
    if (error instanceof z.ZodError) {
      // Format validation errors with detailed path information
      const details = error.issues.map(e => ({
        path: e.path.join('.'),
        message: e.message,
      }));

      const errorMessage = details.map(d => `${d.path}: ${d.message}`).join('; ');

      return {
        error: {
          type: 'validation_error',
          message: `Invalid channel data: ${errorMessage}`,
          details,
        },
      };
    }

    // Unexpected error
    return {
      error: {
        type: 'invalid_json',
        message: error instanceof Error ? error.message : 'Unknown parsing error',
      },
    };
  }
}
