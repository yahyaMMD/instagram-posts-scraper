/**
 * @file scrape.post.ts
 * @date 01-Sep-2024
 * @author Senthilnathan Karuppaiah
 * 
 * @description 
 * This Next.js API route scrapes posts from a public Instagram profile via Instagram web endpoints.
 * It fetches posts, processes image data to base64, and returns the data in JSON format.
 * The API expects the profile ID and the number of posts to fetch as input.
 */

import dayjs from 'dayjs';
import { NextApiRequest, NextApiResponse } from 'next';

interface InstagramPost {
    id: number | string;
    text: string;
    thumbnail_src: string;
    display_url: string;
    shortcode: string;
    base64: string;
    created_at: string;
}

interface ResponseData {
    first: number;
    total: number;
    result?: InstagramPost[];
}

interface SingleProfileScrapeData extends ResponseData {
    profile_id: string;
    username: string;
}

interface ProfileScrapeResponse extends ResponseData {
    profile_id: string;
    username: string;
    success: boolean;
    error?: string;
}

interface MultiProfileResponse {
    summary: {
        requested: number;
        succeeded: number;
        failed: number;
        fetched_posts: number;
    };
    profiles: ProfileScrapeResponse[];
}

interface InstagramApiErrorBody {
    message?: string;
    error?: string;
    status?: string;
}

interface InstagramUserInfoResponse {
    status?: string;
    message?: string;
    error?: string;
    user?: {
        username?: string;
    };
}

interface InstagramFeedItem {
    id?: string;
    pk?: string;
    code?: string;
    taken_at?: number;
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

interface InstagramFeedResponse {
    status?: string;
    message?: string;
    error?: string;
    items?: InstagramFeedItem[];
    num_results?: number;
}

interface InstagramRequestError {
    status: number;
    message: string;
}

const INSTAGRAM_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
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

function extractProfileIdentifiers(body: NextApiRequest['body']): {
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
            .split(/[\n,]+/)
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

function resolvePostCount(value: unknown): number {
    const parsed = Number.parseInt(String(value ?? ''), 10);

    if (!Number.isFinite(parsed)) {
        return 10;
    }

    return Math.min(Math.max(parsed, 1), 50);
}

function isNumericProfileId(value: string): boolean {
    return /^\d+$/.test(value);
}

function pickDisplayUrl(item: InstagramFeedItem): string {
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
            const errorBody = (await response.json()) as InstagramApiErrorBody;
            const message = errorBody.message ?? errorBody.error ?? `Instagram request failed with status ${response.status}.`;
            throw buildInstagramError(response.status, message);
        }

        const errorText = await response.text();
        const compactText = errorText.replace(/\s+/g, ' ').trim();
        throw buildInstagramError(response.status, compactText.slice(0, 220) || `Instagram request failed with status ${response.status}.`);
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
    const userInfo = await fetchInstagramJson<InstagramUserInfoResponse>(url);

    if (userInfo.status === 'fail') {
        throw buildInstagramError(502, userInfo.message ?? userInfo.error ?? 'Instagram failed to resolve profile ID.');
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
        // Keep scraping resilient even if one media file cannot be downloaded.
        return '';
    }
}

async function scrapeProfile(profileIdentifier: string, numberOfPosts: number): Promise<SingleProfileScrapeData> {
    const username = await getUsernameFromIdentifier(profileIdentifier);
    const feedUrl = `https://www.instagram.com/api/v1/feed/user/${encodeURIComponent(username)}/username/?count=${numberOfPosts}`;
    const feed = await fetchInstagramJson<InstagramFeedResponse>(feedUrl);

    if (feed.status === 'fail') {
        throw buildInstagramError(502, feed.message ?? feed.error ?? 'Instagram failed to return profile posts.');
    }

    const items = Array.isArray(feed.items) ? feed.items : [];
    const slicedItems = items.slice(0, numberOfPosts);
    const posts: InstagramPost[] = [];

    for (let i = 0; i < slicedItems.length; i++) {
        const item = slicedItems[i];
        const displayUrl = pickDisplayUrl(item);
        const base64 = await getBase64(displayUrl);
        const caption = item.caption?.text ?? '';
        const timestamp = typeof item.taken_at === 'number' ? item.taken_at : 0;

        posts.unshift({
            id: item.id ?? item.pk ?? i,
            text: caption,
            thumbnail_src: displayUrl,
            display_url: displayUrl,
            shortcode: item.code ?? '',
            base64,
            created_at: timestamp ? dayjs.unix(timestamp).format('DD-MMM-YYYY') : ''
        });
    }

    return {
        profile_id: profileIdentifier,
        username,
        first: posts.length,
        total: feed.num_results ?? posts.length,
        result: posts
    };
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({
            error: 'Method not allowed.',
            message: 'Use POST /api/instagram/scrape.'
        });
    }

    const { identifiers, isMultiRequest, exceedsLimit } = extractProfileIdentifiers(req.body);

    if (exceedsLimit) {
        return res.status(400).json({
            error: 'Too many profile IDs.',
            message: 'You can scrape up to 5 profiles per request.'
        });
    }

    if (identifiers.length === 0) {
        return res.status(400).json({
            error: 'Profile ID is required and cannot be empty.',
            message: 'Please provide one or more valid Instagram profile IDs or usernames.'
        });
    }

    const numberOfPosts = resolvePostCount(req.body?.first);

    if (!isMultiRequest && identifiers.length === 1) {
        try {
            const singleProfile = await scrapeProfile(identifiers[0], numberOfPosts);
            const response: ResponseData = {
                first: singleProfile.first,
                total: singleProfile.total,
                result: singleProfile.result
            };

            return res.status(200).json(response);
        } catch (error) {
            const typedError = error as Partial<InstagramRequestError>;
            const status = typeof typedError.status === 'number' ? typedError.status : 502;
            const message = typeof typedError.message === 'string' ? typedError.message : 'Unexpected error while scraping Instagram.';

            return res.status(status).json({
                error: 'Failed to fetch Instagram profile posts.',
                message,
                hint: 'Use a public profile ID/username and try a smaller "first" value.'
            });
        }
    }

    const settledProfiles = await Promise.allSettled(
        identifiers.map((profileIdentifier) => scrapeProfile(profileIdentifier, numberOfPosts))
    );

    const profiles: ProfileScrapeResponse[] = settledProfiles.map((entry, index) => {
        const requestedIdentifier = identifiers[index];

        if (entry.status === 'fulfilled') {
            return {
                profile_id: entry.value.profile_id,
                username: entry.value.username,
                success: true,
                first: entry.value.first,
                total: entry.value.total,
                result: entry.value.result
            };
        }

        const typedError = entry.reason as Partial<InstagramRequestError>;
        const message = typeof typedError.message === 'string' ? typedError.message : 'Unexpected error while scraping profile.';

        return {
            profile_id: requestedIdentifier,
            username: '',
            success: false,
            first: 0,
            total: 0,
            result: [],
            error: message
        };
    });

    const succeeded = profiles.filter((profile) => profile.success).length;
    const failed = profiles.length - succeeded;
    const fetchedPosts = profiles.reduce((total, profile) => total + profile.first, 0);

    const response: MultiProfileResponse = {
        summary: {
            requested: profiles.length,
            succeeded,
            failed,
            fetched_posts: fetchedPosts
        },
        profiles
    };

    return res.status(200).json(response);
}
