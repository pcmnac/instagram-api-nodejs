const PROFILE_FIELDS = 'user_id,username,account_type,media_count';
const MEDIA_FIELDS =
  'id,username,caption,media_type,media_url,permalink,thumbnail_url,timestamp';

/** An error whose `status` and `message` are safe to send to API clients. */
export class UpstreamError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'UpstreamError';
    this.status = status;
  }
}

/**
 * Adapter for the Instagram API with Instagram Login (graph.instagram.com), which serves Business and
 * Creator accounts. The user access token goes in the Authorization header, never in the URL, and is
 * never logged. Every outbound call has a timeout.
 */
export function createInstagramClient({
  baseUrl,
  version,
  timeoutMs,
  fetchImpl = (...args) => fetch(...args),
  logger = console,
}) {
  async function get(path, params, token) {
    const url = new URL(`${baseUrl}/${version}/${path}`);
    for (const [key, value] of Object.entries(params))
      url.searchParams.set(key, String(value));

    let response;
    try {
      response = await fetchImpl(url, {
        headers: {
          accept: 'application/json',
          authorization: `Bearer ${token}`,
        },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      logger.error(`[instagram] GET /${path} failed: ${error.name}`);
      throw new UpstreamError(504, 'Instagram did not respond in time');
    }

    if (response.ok) {
      try {
        return await response.json();
      } catch {
        throw new UpstreamError(502, 'Instagram returned an invalid response');
      }
    }

    logger.error(`[instagram] GET /${path} answered HTTP ${response.status}`);
    if (
      response.status === 400 ||
      response.status === 401 ||
      response.status === 403
    )
      throw new UpstreamError(
        401,
        'Instagram rejected the token (invalid, expired or missing permissions)',
      );
    if (response.status === 429)
      throw new UpstreamError(
        429,
        'Instagram rate limit reached, try again later',
      );
    throw new UpstreamError(502, 'Instagram is unavailable');
  }

  return {
    async getUserProfile(token) {
      const data = await get('me', { fields: PROFILE_FIELDS }, token);
      return {
        id: data.user_id ?? data.id,
        username: data.username,
        account_type: data.account_type,
        media_count: data.media_count,
      };
    },

    async getRecentMedia(token, { limit = 25 } = {}) {
      const data = await get(
        'me/media',
        { fields: MEDIA_FIELDS, limit },
        token,
      );
      return Array.isArray(data.data) ? data.data : [];
    },
  };
}
