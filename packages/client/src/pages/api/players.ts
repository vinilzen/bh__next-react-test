import type { NFLPlayer, PaginatedResponse } from "@shared/types";
import type { NextApiRequest, NextApiResponse } from "next";
import { fetchAllPlayers } from "./fetchAllPlayers";

// In-memory cache for favorites from the favorites endpoint
let cachedFavorites = new Set<string>();

// In-memory cache
interface Cache {
	data: NFLPlayer[];
	timestamp: number;
}

let cache: Cache | null = null;
const CACHE_TTL = 60 * 1000; // 1 minute in milliseconds

// Sleeper API player response type
export interface SleeperPlayer {
	player_id: string;
	first_name?: string;
	last_name?: string;
	position?: string;
	status?: string;
	[key: string]: unknown;
}

// Function to get current favorites
async function getFavorites(req: NextApiRequest): Promise<Set<string>> {
	try {
		const protocol = req.headers['x-forwarded-proto'] || 'http';
		const host = req.headers['x-forwarded-host'] || req.headers.host;
		const response = await fetch(`${protocol}://${host}/api/favorites`);
		if (response.ok) {
			const data = await response.json();
			return new Set(data.favorites);
		}
	} catch (error) {
		// Silently fail, return cached
	}
	return cachedFavorites;
}

export default async function handler(
	req: NextApiRequest,
	res: NextApiResponse<PaginatedResponse<NFLPlayer> | { error: string }>,
) {
	if (req.method !== "GET") {
		return res.status(405).json({ error: "Method not allowed" });
	}

	try {
		const now = Date.now();
		console.log(`\n📊 [API Route] Request received at ${new Date(now).toISOString()}`);

		// Check if cache is valid
		if (!cache || now - cache.timestamp >= CACHE_TTL) {
			const cacheAge = cache ? Math.floor((now - cache.timestamp) / 1000) : 0;
			console.log(
				cache 
					? `❌ [CACHE] Cache expired (age: ${cacheAge}s, TTL: ${CACHE_TTL / 1000}s) - fetching fresh data` 
					: "❌ [CACHE] Cache is empty - fetching fresh data"
			);
			const players = await fetchAllPlayers();
			cache = { data: players, timestamp: now };
			console.log(`💾 [CACHE] Data cached. Will expire at ${new Date(now + CACHE_TTL).toISOString()}`);
		} else {
			const cacheAge = Math.floor((now - cache.timestamp) / 1000);
			const timeRemaining = Math.floor((CACHE_TTL - (now - cache.timestamp)) / 1000);
			console.log(`✨ [CACHE HIT] Returning cached data (age: ${cacheAge}s, expires in: ${timeRemaining}s)`);
		}

		// Parse filter params
		const searchQuery = (req.query.q as string)?.toLowerCase() || "";
		const positionFilter = (req.query.position as string) || "";
		const teamFilter = (req.query.team as string)?.toLowerCase() || "";
		const statusFilter = (req.query.status as string) || "";
		const favoriteOnly = req.query.favoriteOnly === "true";

		// Parse sort params
		const sortBy = (req.query.sort as string) || "";
		const sortOrder = (req.query.order as string) || "asc";

		// Apply filters
		let filteredData = cache.data;

		if (searchQuery) {
			filteredData = filteredData.filter((player) =>
				`${player.first_name} ${player.last_name}`.toLowerCase().includes(searchQuery)
			);
		}

		if (positionFilter) {
			filteredData = filteredData.filter((player) => player.position === positionFilter);
		}

		if (teamFilter) {
			filteredData = filteredData.filter((player) =>
				player.team?.toLowerCase().includes(teamFilter)
			);
		}

		if (statusFilter) {
			filteredData = filteredData.filter((player) => player.status === statusFilter);
		}

		// Apply favorites filter
		if (favoriteOnly) {
			const favorites = await getFavorites(req);
			filteredData = filteredData.filter((player) => favorites.has(player.id));
		}

		// Apply sorting
		if (sortBy) {
			filteredData = [...filteredData].sort((a, b) => {
				let aValue: any = (a as any)[sortBy];
				let bValue: any = (b as any)[sortBy];

				// Handle null/undefined values
				if (aValue == null && bValue == null) return 0;
				if (aValue == null) return sortOrder === "asc" ? 1 : -1;
				if (bValue == null) return sortOrder === "asc" ? -1 : 1;

				// Convert to lowercase for string comparison
				if (typeof aValue === "string") aValue = aValue.toLowerCase();
				if (typeof bValue === "string") bValue = bValue.toLowerCase();

				// Compare values
				if (aValue < bValue) {
					return sortOrder === "asc" ? -1 : 1;
				}
				if (aValue > bValue) {
					return sortOrder === "asc" ? 1 : -1;
				}
				return 0;
			});
		}

		// Parse pagination params
		const page = Math.max(1, parseInt(req.query.page as string) || 1);
		const limit = Math.max(
			1,
			Math.min(100, parseInt(req.query.limit as string) || 20),
		);

		const total = filteredData.length;
		const totalPages = Math.ceil(total / limit);
		const startIndex = (page - 1) * limit;
		const endIndex = startIndex + limit;

		// Slice data for current page
		const paginatedData = filteredData.slice(startIndex, endIndex);

		console.log(`📦 [RESPONSE] Sending page ${page}/${totalPages} (${paginatedData.length} players, items ${startIndex + 1}-${Math.min(endIndex, total)})`);

		const response: PaginatedResponse<NFLPlayer> = {
			data: paginatedData,
			pagination: {
				page,
				limit,
				total,
				totalPages,
			},
		};

		return res.status(200).json(response);
	} catch (error) {
		console.error("❌ [ERROR] Error in players API route:", error);
		return res.status(500).json({
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
}
