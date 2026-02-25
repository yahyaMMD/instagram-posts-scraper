"use client";
/* eslint-disable @next/next/no-img-element */

import { FormEvent, useState } from "react";

interface ScrapedPost {
  id: number | string;
  text: string;
  thumbnail_src: string;
  display_url: string;
  shortcode: string;
  created_at: string;
}

interface SingleScrapeResponse {
  first: number;
  total: number;
  result: Array<ScrapedPost & { base64?: string }>;
}

interface ProfileScrapeResponse {
  profile_id: string;
  username: string;
  success: boolean;
  first: number;
  total: number;
  result: Array<ScrapedPost & { base64?: string }>;
  error?: string;
}

interface MultiProfileScrapeResponse {
  summary: {
    requested: number;
    succeeded: number;
    failed: number;
    fetched_posts: number;
  };
  profiles: ProfileScrapeResponse[];
}

interface ScrapeErrorPayload {
  error?: string;
  message?: string;
  hint?: string;
}

const DEFAULT_POST_COUNT = "6";
const MAX_PROFILES = 5;

interface ViewProfile {
  profile_id: string;
  username: string;
  success: boolean;
  first: number;
  total: number;
  result: ScrapedPost[];
  error?: string;
}

interface ViewData {
  summary: {
    requested: number;
    succeeded: number;
    failed: number;
    fetched_posts: number;
  };
  profiles: ViewProfile[];
}

function normalizeIdentifier(value: string): string {
  return value.trim().replace(/^@/, "");
}

function parseProfileIdentifiers(value: string): string[] {
  const raw = value.split(/[\n,]+/).map((entry) => normalizeIdentifier(entry));
  return Array.from(new Set(raw.filter(Boolean)));
}

function normalizePosts(posts: Array<ScrapedPost & { base64?: string }>): ScrapedPost[] {
  return posts.map((post) => ({
    id: post.id,
    text: post.text ?? "",
    thumbnail_src: post.thumbnail_src ?? "",
    display_url: post.display_url ?? "",
    shortcode: post.shortcode ?? "",
    created_at: post.created_at ?? "",
  }));
}

function isMultiPayload(payload: unknown): payload is MultiProfileScrapeResponse {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  return Array.isArray((payload as MultiProfileScrapeResponse).profiles);
}

function isSinglePayload(payload: unknown): payload is SingleScrapeResponse {
  if (!payload || typeof payload !== "object") {
    return false;
  }

  return Array.isArray((payload as SingleScrapeResponse).result);
}

export default function Home() {
  const [profileIdsInput, setProfileIdsInput] = useState("");
  const [postCount, setPostCount] = useState(DEFAULT_POST_COUNT);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ViewData | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const profileIds = parseProfileIdentifiers(profileIdsInput);
    const parsedCount = Number.parseInt(postCount, 10);

    if (profileIds.length === 0) {
      setError("At least one profile ID is required.");
      return;
    }

    if (profileIds.length > MAX_PROFILES) {
      setError(`You can scrape up to ${MAX_PROFILES} profile IDs at a time.`);
      return;
    }

    if (!Number.isFinite(parsedCount) || parsedCount < 1 || parsedCount > 50) {
      setError("Post count must be between 1 and 50.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/instagram/scrape", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          profile_ids: profileIds,
          first: parsedCount,
        }),
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const apiError = payload as ScrapeErrorPayload | null;
        throw new Error(
          apiError?.message ??
            apiError?.error ??
            "Unable to fetch posts. Please try again."
        );
      }

      if (isMultiPayload(payload)) {
        const cleanProfiles = payload.profiles.map((profile) => ({
          profile_id: profile.profile_id,
          username: profile.username ?? "",
          success: Boolean(profile.success),
          first: Number(profile.first) || 0,
          total: Number(profile.total) || 0,
          result: Array.isArray(profile.result) ? normalizePosts(profile.result) : [],
          error: profile.error,
        }));

        setData({
          summary: {
            requested: Number(payload.summary?.requested) || cleanProfiles.length,
            succeeded:
              Number(payload.summary?.succeeded) ||
              cleanProfiles.filter((profile) => profile.success).length,
            failed:
              Number(payload.summary?.failed) ||
              cleanProfiles.filter((profile) => !profile.success).length,
            fetched_posts:
              Number(payload.summary?.fetched_posts) ||
              cleanProfiles.reduce((total, profile) => total + profile.first, 0),
          },
          profiles: cleanProfiles,
        });
      } else if (isSinglePayload(payload)) {
        const cleanPosts = normalizePosts(payload.result);
        setData({
          summary: {
            requested: 1,
            succeeded: 1,
            failed: 0,
            fetched_posts: cleanPosts.length,
          },
          profiles: [
            {
              profile_id: profileIds[0],
              username: "",
              success: true,
              first: Number(payload.first) || cleanPosts.length,
              total: Number(payload.total) || cleanPosts.length,
              result: cleanPosts,
            },
          ],
        });
      } else {
        throw new Error("Unexpected response from scraper API.");
      }
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Unexpected error while fetching posts.";
      setError(message);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="app-shell min-h-screen px-4 py-10 sm:px-7 lg:px-10">
      <div className="studio-grid" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-7">
        <header className="reveal">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-strong)]">
            Instagram Scraper Studio
          </p>
          <h1 className="display-font text-3xl font-semibold leading-tight text-[var(--ink-950)] sm:text-5xl">
            Fetch Public Instagram Posts from Multiple Profiles
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-[var(--ink-700)] sm:text-base">
            Enter up to five profile IDs and choose the number of posts to
            fetch for each one. The app will call your scraper API and render
            grouped results instantly.
          </p>
        </header>

        <section className="studio-card reveal delay-1 p-5 sm:p-7">
          <form
            className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_0.5fr_0.5fr]"
            onSubmit={handleSubmit}
          >
            <label className="text-sm font-medium text-[var(--ink-700)]">
              Profile IDs ({MAX_PROFILES} max)
              <textarea
                className="studio-input studio-textarea mt-2"
                value={profileIdsInput}
                onChange={(event) => setProfileIdsInput(event.target.value)}
                placeholder={
                  "47972691191\n25025320\nyour_next_profile_id"
                }
                rows={5}
              />
            </label>

            <label className="text-sm font-medium text-[var(--ink-700)]">
              Number of Posts
              <input
                className="studio-input mt-2"
                type="number"
                value={postCount}
                onChange={(event) => setPostCount(event.target.value)}
                min={1}
                max={50}
              />
            </label>

            <div className="flex items-end">
              <button
                className="studio-btn w-full"
                type="submit"
                disabled={isLoading}
              >
                {isLoading ? "Fetching posts..." : "Get Posts"}
              </button>
            </div>
          </form>

          <p className="mt-4 text-xs text-[var(--ink-500)]">
            Tip: Add one profile ID per line or comma-separated values. You can
            use this API from other apps at
            <span className="mono ml-1">/api/instagram/scrape</span>.
          </p>

          {error ? (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}
        </section>

        <section className="reveal delay-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="display-font text-2xl font-semibold text-[var(--ink-950)]">
            Results
          </h2>

          {data ? (
            <div className="rounded-xl border border-[var(--line)] bg-white/70 px-3 py-2 text-xs text-[var(--ink-700)]">
              Profiles:{" "}
              <span className="font-semibold">{data.summary.requested}</span> •
              Success:{" "}
              <span className="font-semibold">{data.summary.succeeded}</span> •
              Failed:{" "}
              <span className="font-semibold">{data.summary.failed}</span> •
              Posts fetched:{" "}
              <span className="font-semibold">{data.summary.fetched_posts}</span>
            </div>
          ) : null}
        </section>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4].map((item) => (
              <div
                className="studio-card h-[370px] animate-pulse bg-white/60"
                key={item}
              />
            ))}
          </div>
        ) : null}

        {!isLoading && !data ? (
          <div className="studio-card p-6 text-sm text-[var(--ink-600)]">
            Submit the form to load posts for up to five profiles.
          </div>
        ) : null}

        {!isLoading &&
        data &&
        data.profiles.every((profile) => !profile.success || profile.result.length === 0) ? (
          <div className="studio-card p-6 text-sm text-[var(--ink-600)]">
            No posts were returned for the requested profiles.
          </div>
        ) : null}

        {!isLoading && data ? (
          <div className="flex flex-col gap-6">
            {data.profiles.map((profile, profileIndex) => (
              <section
                className="studio-card reveal p-5 sm:p-6"
                key={`${profile.profile_id}-${profileIndex}`}
                style={{
                  animationDelay: `${Math.min(profileIndex, 6) * 0.06}s`,
                }}
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="display-font text-xl font-semibold text-[var(--ink-950)]">
                      {profile.username
                        ? `@${profile.username}`
                        : profile.profile_id}
                    </h3>
                    <p className="mono mt-1 text-xs text-[var(--ink-400)]">
                      Profile ID: {profile.profile_id}
                    </p>
                  </div>

                  <div
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      profile.success
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-red-200 bg-red-50 text-red-700"
                    }`}
                  >
                    {profile.success
                      ? `${profile.first} fetched / ${profile.total} available`
                      : "Request failed"}
                  </div>
                </div>

                {!profile.success ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {profile.error || "Failed to fetch this profile."}
                  </div>
                ) : null}

                {profile.success && profile.result.length === 0 ? (
                  <div className="rounded-xl border border-[var(--line)] bg-white/70 px-4 py-3 text-sm text-[var(--ink-600)]">
                    No posts were returned for this profile.
                  </div>
                ) : null}

                {profile.success && profile.result.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {profile.result.map((post, postIndex) => (
                      <article
                        className="studio-card overflow-hidden"
                        key={`${profile.profile_id}-${post.id}-${postIndex}`}
                      >
                        <img
                          alt={
                            post.text
                              ? post.text.slice(0, 120)
                              : `Instagram post ${postIndex + 1}`
                          }
                          className="aspect-[4/5] w-full bg-slate-100 object-cover"
                          loading="lazy"
                          src={post.display_url || post.thumbnail_src}
                        />

                        <div className="p-4">
                          <div className="mb-2 flex items-center justify-between gap-3 text-xs text-[var(--ink-500)]">
                            <span>{post.created_at || "Unknown date"}</span>
                            {post.shortcode ? (
                              <a
                                className="font-medium text-[var(--brand-strong)] hover:underline"
                                href={`https://www.instagram.com/p/${post.shortcode}/`}
                                rel="noreferrer"
                                target="_blank"
                              >
                                Open Post
                              </a>
                            ) : null}
                          </div>

                          <p className="caption-truncate text-sm leading-6 text-[var(--ink-800)]">
                            {post.text || "No caption available."}
                          </p>

                          <p className="mono mt-3 text-xs text-[var(--ink-400)]">
                            Post ID: {post.id}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </section>
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
