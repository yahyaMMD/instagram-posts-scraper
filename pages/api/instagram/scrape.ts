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
import {
    extractProfileIdentifiers,
    resolveHours,
    scrapePostsByTimeWithStats
} from '../../../lib/instagram';

// --- response shapes ------------------------------------------------------

interface SerializedPost {
    id: number | string;
    text: string;
    thumbnail_src: string;
    display_url: string;
    shortcode: string;
    base64: string;
    created_at: string; // ISO or formatted string for transport
    profile_id: string;
    username: string;
}

interface TimeWindowResponse {
    summary: {
        requested: number;
        succeeded: number;
        failed: number;
        fetched_posts: number;
    };
    posts: SerializedPost[];
}

interface ScrapeErrorPayload {
    error?: string;
    message?: string;
    hint?: string;
}

// ---------------------------------------------------------------------------
// handler
// ---------------------------------------------------------------------------

export default async function handler(
    req: NextApiRequest,
    res: NextApiResponse
) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({
            error: 'Method not allowed.',
            message: 'Use POST /api/instagram/scrape.'
        });
    }

    const { identifiers, exceedsLimit } = extractProfileIdentifiers(req.body);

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

    const hours = resolveHours(req.body?.hours);

    try {
        const { posts, summary } = await scrapePostsByTimeWithStats(
            identifiers,
            hours
        );

        const serialized: TimeWindowResponse = {
            summary: {
                requested: summary.requested,
                succeeded: summary.succeeded,
                failed: summary.failed,
                fetched_posts: posts.length
            },
            posts: posts.map((p) => ({
                id: p.id,
                text: p.text,
                thumbnail_src: p.thumbnail_src,
                display_url: p.display_url,
                shortcode: p.shortcode,
                base64: p.base64,
                created_at: dayjs(p.created_at).format('DD-MMM-YYYY HH:mm'),
                profile_id: p.profile_id,
                username: p.username
            }))
        };

        return res.status(200).json(serialized);
    } catch (error) {
        const typedError = error as Partial<{ status: number; message: string }>;
        const status = typeof typedError.status === 'number' ? typedError.status : 502;
        const message =
            typeof typedError.message === 'string'
                ? typedError.message
                : 'Unexpected error while scraping Instagram.';

        return res.status(status).json({
            error: 'Failed to fetch Instagram profile posts.',
            message,
            hint: 'Ensure the profiles are public and try again.'
        });
    }
}

