import { NFLPlayer, SleeperPlayer } from "@shared/types";

interface Cache {
	data: NFLPlayer[];
	timestamp: number;
}

class PlayersService {
	private cache: Cache | null = null;
	private readonly CACHE_TTL = 60 * 60 * 1000; // 1 hour in milliseconds
	private readonly SLEEPER_API_URL = "https://api.sleeper.app/v1/players/nfl";

	/**
	 * Fetches all players from Sleeper API or returns cached data
	 */
	async getAllPlayers(): Promise<NFLPlayer[]> {
		const now = Date.now();

		// Check if cache is valid
		if (!this.cache || now - this.cache.timestamp >= this.CACHE_TTL) {
			const cacheAge = this.cache ? Math.floor((now - this.cache.timestamp) / 1000) : 0;
			console.log(
				this.cache
					? `❌ [CACHE] Cache expired (age: ${cacheAge}s, TTL: ${this.CACHE_TTL / 1000}s) - fetching fresh data`
					: "❌ [CACHE] Cache is empty - fetching fresh data"
			);

			const players = await this.fetchPlayersFromSleeper();
			this.cache = { data: players, timestamp: now };
			console.log(`💾 [CACHE] Data cached with ${players.length} players. Will expire at ${new Date(now + this.CACHE_TTL).toISOString()}`);
		} else {
			const cacheAge = Math.floor((now - this.cache.timestamp) / 1000);
			const timeRemaining = Math.floor((this.CACHE_TTL - (now - this.cache.timestamp)) / 1000);
			console.log(`✨ [CACHE HIT] Returning cached data (age: ${cacheAge}s, expires in: ${timeRemaining}s)`);
		}

		return this.cache.data;
	}

	/**
	 * Fetches players from Sleeper API
	 */
	private async fetchPlayersFromSleeper(): Promise<NFLPlayer[]> {
		console.log("🌐 [API] Fetching data from Sleeper API...");
		const startTime = Date.now();

		const response = await fetch(this.SLEEPER_API_URL);

		if (!response.ok) {
			throw new Error(`Failed to fetch players: ${response.statusText}`);
		}

		const data = await response.json() as Record<string, SleeperPlayer>;

		// Transform data to NFLPlayer array
		const players: NFLPlayer[] = Object.values(data).map((player) => ({
			id: player.player_id,
			first_name: player.first_name || "",
			last_name: player.last_name || "",
			position: player.position || "",
			status: player.status || "",
			team: player.team || null,
			number: player.number || null,
			age: player.age || null,
			height: player.height || null,
			weight: player.weight || null,
			college: player.college || null,
			years_exp: player.years_exp || null,
		}));

		const duration = Date.now() - startTime;
		console.log(`✅ [API] Successfully fetched ${players.length} players from Sleeper API in ${duration}ms`);

		return players;
	}

	/**
	 * Forces a cache refresh
	 */
	async refreshCache(): Promise<NFLPlayer[]> {
		console.log("🔄 [CACHE] Forcing cache refresh...");
		this.cache = null;
		return this.getAllPlayers();
	}

	/**
	 * Gets cache info
	 */
	getCacheInfo(): { isCached: boolean; age?: number; expiresIn?: number } {
		if (!this.cache) {
			return { isCached: false };
		}

		const now = Date.now();
		const age = Math.floor((now - this.cache.timestamp) / 1000);
		const expiresIn = Math.floor((this.CACHE_TTL - (now - this.cache.timestamp)) / 1000);

		return {
			isCached: true,
			age,
			expiresIn: expiresIn > 0 ? expiresIn : 0,
		};
	}
}

// Export a singleton instance
export const playersService = new PlayersService();

