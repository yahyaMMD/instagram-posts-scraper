import dayjs from 'dayjs';

/**
 * Core TikTok scraper utilities reused across the API and (potentially) other
 * parts of the app.  The main goal is to keep network logic out of the UI so
 * it can be tested or replaced independently.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface InstagramRawFeedItem {
    id?: string;
    pk?: string;
    code?: string;
    taken_at?: number; // seconds since epoch
    display_uri?: string;
    image_versions2?: {
        candidates?: Array<{
            url?: string;
        }>;
    };
    caption?: {
        text?: string;
    } | null;
}

export interface InstagramFeedResponse {
    status?: string;
    message?: string;
    error?: string;
    items?: InstagramRawFeedItem[];
    num_results?: number;
    more_available?: boolean;
    next_max_id?: string;
}

export interface InstagramRequestError {
    status: number;
    message: string;
}

export interface Post {
    id: number | string;
    text: string;
    thumbnail_src: string;
    display_url: string;
    shortcode: string;
    base64: string;
    created_at: Date; // converted from timestamp for easier comparisons
    profile_id: string; // original identifier provided by caller
    username: string;    // resolved Instagram username (may be same as profile_id)
}

// ---------------------------------------------------------------------------
// Constants & helpers
// ---------------------------------------------------------------------------

const INSTAGRAM_HEADERS = {
    'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'x-ig-app-id': '936619743392459',
    'x-requested-with': 'XMLHttpRequest',
    Accept: 'application/json',
    Origin: 'https://www.instagram.com',
    Referer: 'https://www.instagram.com/',
    'Sec-Fetch-Dest': 'empty',
    'Sec-Fetch-Mode': 'cors',
    'Sec-Fetch-Site': 'same-origin'
};

function normalizeIdentifier(value: unknown): string {
    if (typeof value !== 'string') {
        return '';
    }

    return value.trim().replace(/^@/, '');
}

// very small utility; kept here so that the API route can import it too
export function extractProfileIdentifiers(body: any): {
    identifiers: string[];
    isMultiRequest: boolean;
    exceedsLimit: boolean;
} {
    let identifiers: string[] = [];
    let isMultiRequest = false;

    if (Array.isArray(body?.profile_ids)) {
        isMultiRequest = true;
        identifiers = body.profile_ids.map((item: unknown) => normalizeIdentifier(item));
    } else if (typeof body?.profile_ids === 'string') {
        isMultiRequest = true;
        identifiers = body.profile_ids
            .split(/[,\n]+/)
            .map((item: string) => normalizeIdentifier(item));
    }

    if (identifiers.length === 0) {
        const fallbackIdentifier = normalizeIdentifier(body?.profile_id ?? body?.username);
        if (fallbackIdentifier) {
            identifiers = [fallbackIdentifier];
        }
    }

    const uniqueIdentifiers = Array.from(new Set(identifiers.filter(Boolean)));

    return {
        identifiers: uniqueIdentifiers,
        isMultiRequest: isMultiRequest || uniqueIdentifiers.length > 1,
        exceedsLimit: uniqueIdentifiers.length > 5
    };
}

function resolveHours(value: unknown): number {
    const parsed = Number.parseFloat(String(value ?? ''));

    if (!Number.isFinite(parsed) || parsed <= 0) {
        return 24; // default to last 24 hours
    }

    return Math.min(Math.max(parsed, 1), 168); // clamp between 1h and one week
}

function isNumericProfileId(value: string): boolean {
    return /^\d+$/.test(value);
}

function pickDisplayUrl(item: InstagramRawFeedItem): string {
    const candidate = item.image_versions2?.candidates?.find((entry) => Boolean(entry?.url));
    return candidate?.url ?? item.display_uri ?? '';
}

function buildInstagramError(status: number, message: string): InstagramRequestError {
    return { status, message };
}

async function fetchInstagramJson<T>(url: string): Promise<T> {
    const response = await fetch(url, {
        headers: INSTAGRAM_HEADERS
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (!response.ok) {
        if (isJson) {
            const errorBody = (await response.json()) as any;
            const message =
                errorBody.message ??
                errorBody.error ??
                `Instagram request failed with status ${response.status}.`;
            throw buildInstagramError(response.status, message);
        }

        const errorText = await response.text();
        const compactText = errorText.replace(/\s+/g, ' ').trim();
        throw buildInstagramError(
            response.status,
            compactText.slice(0, 220) ||
                `Instagram request failed with status ${response.status}.`
        );
    }

    if (!isJson) {
        throw buildInstagramError(502, 'Instagram returned a non-JSON response.');
    }

    return (await response.json()) as T;
}

async function getUsernameFromIdentifier(identifier: string): Promise<string> {
    if (!isNumericProfileId(identifier)) {
        return identifier;
    }

    const url = `https://www.instagram.com/api/v1/users/${identifier}/info/`;
    const userInfo = await fetchInstagramJson<any>(url);

    if (userInfo.status === 'fail') {
        throw buildInstagramError(
            502,
            userInfo.message ?? userInfo.error ?? 'Instagram failed to resolve profile ID.'
        );
    }

    const username = userInfo.user?.username?.trim();

    if (!username) {
        throw buildInstagramError(404, 'Unable to resolve username from profile ID.');
    }

    return username;
}

async function getBase64(displayUrl: string): Promise<string> {
    if (!displayUrl) {
        return '';
    }

    try {
        const img = await fetch(displayUrl, {
            headers: {
                'User-Agent': INSTAGRAM_HEADERS['User-Agent']
            }
        })
            .then((res) => res.arrayBuffer())
            .then((arrayBuffer) => Buffer.from(arrayBuffer))
            .then((buffer) => buffer.toString('base64'));

        return img;
    } catch {
        // keep scraping resilient even if one media file cannot be downloaded
        return '';
    }
}

// ---------------------------------------------------------------------------
// Cleaning / post-processing (placeholder for future feature)
// ---------------------------------------------------------------------------

/**
 * Pass-through implementation today; later we will remove near-duplicate posts
 * and perform other sanitisation.
 */
export function cleanPosts(posts: Post[]): Post[] {
    // TODO: implement similarity detection / deduplication
    return posts;
}

// ---------------------------------------------------------------------------
// Time‑based scraping helpers
// ---------------------------------------------------------------------------

/**
 * Scrapes a single profile until posts older than the supplied threshold are
 * encountered.  The underlying Instagram API is paginated; we repeatedly
 * request 50 items and use the `max_id` cursor to walk back in time.  The
 * returned posts array is in descending timestamp order (newest first).
 */
async function scrapeProfileUntil(
    profileIdentifier: string,
    thresholdMs: number
): Promise<Post[]> {
    const username = await getUsernameFromIdentifier(profileIdentifier);
    const posts: Post[] = [];
    let nextMaxId = '';
    let keepGoing = true;

    while (keepGoing) {
        const feedUrl =
            `https://www.instagram.com/api/v1/feed/user/${encodeURIComponent(
                username
            )}/username/?count=50` +
            (nextMaxId ? `&max_id=${encodeURIComponent(nextMaxId)}` : '');

        const feed = await fetchInstagramJson<InstagramFeedResponse>(feedUrl);
        const items = Array.isArray(feed.items) ? feed.items : [];
        if (items.length === 0) {
            break;
        }

        for (const item of items) {
            const tsSec = typeof item.taken_at === 'number' ? item.taken_at : 0;
            const tsMs = tsSec * 1000;
            if (tsMs < thresholdMs) {
                keepGoing = false;
                break;
            }

            const displayUrl = pickDisplayUrl(item);
            const base64 = await getBase64(displayUrl);

            posts.push({
                id: item.id ?? item.pk ?? '',
                text: item.caption?.text ?? '',
                thumbnail_src: displayUrl,
                display_url: displayUrl,
                shortcode: item.code ?? '',
                base64,
                created_at: new Date(tsMs),
                profile_id: profileIdentifier,
                username
            });
        }

        if (!keepGoing) {
            break;
        }

        // Attempt to obtain a cursor for the next page.  The private API may
        // return `next_max_id` or we can fall back to the last item's id.
        const last = items[items.length - 1];
        nextMaxId = '';
        if (feed.next_max_id) {
            nextMaxId = feed.next_max_id;
        } else if (last?.id) {
            nextMaxId = last.id;
        } else if (last?.pk) {
            nextMaxId = last.pk;
        }

        if (!nextMaxId) {
            break;
        }

        // small sanity guard to avoid infinite loops
        if (posts.length > 1000) {
            break;
        }
    }

    return posts;
}

/**
 * Public helper that scrapes multiple pages and returns a merged, de‑duplicated
 * and sorted list of posts that fall within the past `hours` hours.
 */
export interface ScrapeSummary {
    requested: number;
    succeeded: number;
    failed: number;
}

interface ScrapeResult {
    posts: Post[];
    summary: ScrapeSummary;
}

/**
 * Internal helper which performs the heavy lifting and also returns statistics
 * about how many pages succeeded / failed.  This is primarily consumed by the
 * API route, but we expose the simpler wrapper below for clients that only
 * care about the returned posts array.
 */
async function scrapePostsByTimeWithStats(
    pageIds: string[],
    hours: number
): Promise<ScrapeResult> {
    const thresholdMs = dayjs().subtract(hours, 'hour').valueOf();

    const settled = await Promise.allSettled(
        pageIds.map((pid) => scrapeProfileUntil(pid, thresholdMs))
    );

    let allPosts: Post[] = [];
    const requested = pageIds.length;
    let succeeded = 0;

    for (const entry of settled) {
        if (entry.status === 'fulfilled') {
            succeeded += 1;
            allPosts.push(...entry.value);
        } else {
            // errors are deliberately ignored; set count but keep going
        }
    }

    // remove duplicates based on id
    const seen = new Set<string | number>();
    allPosts = allPosts.filter((p) => {
        if (seen.has(p.id)) {
            return false;
        }
        seen.add(p.id);
        return true;
    });

    // cleaning hook (placeholder)
    allPosts = cleanPosts(allPosts);

    // sort newest first
    allPosts.sort((a, b) => b.created_at.getTime() - a.created_at.getTime());

    return {
        posts: allPosts,
        summary: {
            requested,
            succeeded,
            failed: requested - succeeded
        }
    };
}

/**
 * Public wrapper as originally required by the specification.  Callers can
 * ignore the extra statistics if they don't need them.
 */
export async function scrapePostsByTime(
    pageIds: string[],
    hours: number
): Promise<Post[]> {
    const { posts } = await scrapePostsByTimeWithStats(pageIds, hours);
    return posts;
}

// export helper so that callers (such as the API route) can access the
// statistics when necessary.
export { scrapePostsByTimeWithStats };

// export helpers for tests or other modules
export { resolveHours };
