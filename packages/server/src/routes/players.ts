import { Router, Request, Response } from "express";
import { playersService } from "../services/playersService";
import { NFLPlayer, PaginatedResponse, PlayersQueryParams } from "@shared/types";

const router = Router();

/**
 * Helper function to filter players based on query parameters
 */
function filterPlayers(players: NFLPlayer[], params: PlayersQueryParams): NFLPlayer[] {
	let filtered = [...players];

	// Filter by team
	if (params.team) {
		const teamUpper = params.team.toUpperCase();
		filtered = filtered.filter(
			(player) => player.team?.toUpperCase() === teamUpper
		);
	}

	// Filter by position
	if (params.position) {
		const positionUpper = params.position.toUpperCase();
		filtered = filtered.filter(
			(player) => player.position?.toUpperCase() === positionUpper
		);
	}

	// Filter by status
	if (params.status) {
		const statusLower = params.status.toLowerCase();
		filtered = filtered.filter(
			(player) => player.status?.toLowerCase() === statusLower
		);
	}

	// Global search across multiple fields
	if (params.q) {
		const searchTerm = params.q.toLowerCase();
		filtered = filtered.filter((player) => {
			const fullName = `${player.first_name} ${player.last_name}`.toLowerCase();
			const searchableFields = [
				fullName,
				player.first_name?.toLowerCase(),
				player.last_name?.toLowerCase(),
				player.position?.toLowerCase(),
				player.team?.toLowerCase(),
				player.college?.toLowerCase(),
			];

			return searchableFields.some((field) => field?.includes(searchTerm));
		});
	}

	return filtered;
}

/**
 * Helper function to sort players
 */
function sortPlayers(
	players: NFLPlayer[],
	sortField: string = "last_name",
	order: "asc" | "desc" = "asc"
): NFLPlayer[] {
	const sorted = [...players];

	sorted.sort((a, b) => {
		let aValue: any = a[sortField as keyof NFLPlayer];
		let bValue: any = b[sortField as keyof NFLPlayer];

		// Handle null/undefined values - push them to the end
		if (aValue === null || aValue === undefined) return 1;
		if (bValue === null || bValue === undefined) return -1;

		// Convert to lowercase for string comparison
		if (typeof aValue === "string") aValue = aValue.toLowerCase();
		if (typeof bValue === "string") bValue = bValue.toLowerCase();

		// Compare values
		if (aValue < bValue) return order === "asc" ? -1 : 1;
		if (aValue > bValue) return order === "asc" ? 1 : -1;
		return 0;
	});

	return sorted;
}

/**
 * Helper function to paginate results
 */
function paginatePlayers(
	players: NFLPlayer[],
	page: number,
	limit: number
): { data: NFLPlayer[]; pagination: PaginatedResponse<NFLPlayer>["pagination"] } {
	const total = players.length;
	const totalPages = Math.ceil(total / limit);
	const startIndex = (page - 1) * limit;
	const endIndex = startIndex + limit;

	const paginatedData = players.slice(startIndex, endIndex);

	return {
		data: paginatedData,
		pagination: {
			page,
			limit,
			total,
			totalPages,
		},
	};
}

/**
 * GET /api/players
 * Main endpoint with filtering, sorting, searching, and pagination
 */
router.get("/", async (req: Request, res: Response) => {
	try {
		const startTime = Date.now();
		console.log(`\n📊 [API Route] Request received at ${new Date().toISOString()}`);
		console.log(`📝 [Query Params]:`, req.query);

		// Parse query parameters
		const params: PlayersQueryParams = {
			page: Math.max(1, parseInt(req.query.page as string) || 1),
			limit: Math.max(1, Math.min(100, parseInt(req.query.limit as string) || 20)),
			sort: (req.query.sort as string) || "last_name",
			order: (req.query.order as "asc" | "desc") || "asc",
			team: req.query.team as string,
			position: req.query.position as string,
			status: req.query.status as string,
			q: req.query.q as string,
		};

		// Get all players (from cache or API)
		const allPlayers = await playersService.getAllPlayers();
		console.log(`📊 [Data] Total players in dataset: ${allPlayers.length}`);

		// Apply filtering
		let filteredPlayers = filterPlayers(allPlayers, params);
		console.log(`🔍 [Filter] Players after filtering: ${filteredPlayers.length}`);

		// Apply sorting
		filteredPlayers = sortPlayers(filteredPlayers, params.sort, params.order);
		console.log(`🔢 [Sort] Sorted by '${params.sort}' in '${params.order}' order`);

		// Apply pagination
		const result = paginatePlayers(
			filteredPlayers,
			params.page!,
			params.limit!
		);

		const duration = Date.now() - startTime;
		console.log(
			`📦 [Response] Sending page ${result.pagination.page}/${result.pagination.totalPages} ` +
			`(${result.data.length} players) - Request processed in ${duration}ms`
		);

		// Get cache info
		const cacheInfo = playersService.getCacheInfo();

		const response: PaginatedResponse<NFLPlayer> = {
			data: result.data,
			pagination: result.pagination,
		};

		// Add cache info to response headers
		if (cacheInfo.isCached) {
			res.setHeader("X-Cache-Age", cacheInfo.age!.toString());
			res.setHeader("X-Cache-Expires-In", cacheInfo.expiresIn!.toString());
		}

		res.json(response);
	} catch (error) {
		console.error("❌ [ERROR] Error in players API route:", error);
		res.status(500).json({
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

/**
 * POST /api/players/refresh
 * Force cache refresh
 */
router.post("/refresh", async (req: Request, res: Response) => {
	try {
		console.log(`\n🔄 [API Route] Cache refresh requested at ${new Date().toISOString()}`);
		const players = await playersService.refreshCache();
		res.json({
			message: "Cache refreshed successfully",
			playerCount: players.length,
		});
	} catch (error) {
		console.error("❌ [ERROR] Error refreshing cache:", error);
		res.status(500).json({
			error: error instanceof Error ? error.message : "Internal server error",
		});
	}
});

/**
 * GET /api/players/cache-info
 * Get cache information
 */
router.get("/cache-info", (req: Request, res: Response) => {
	const cacheInfo = playersService.getCacheInfo();
	res.json(cacheInfo);
});

export default router;

