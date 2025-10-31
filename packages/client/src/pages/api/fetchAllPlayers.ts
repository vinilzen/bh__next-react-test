import type { NFLPlayer, SleeperPlayer } from "@shared/types";
import { getSleeperNFLPlayersUrl } from "../../config/api";

export async function fetchAllPlayers(): Promise<NFLPlayer[]> {
	console.log("🌐 [API] Fetching data from Sleeper API...");
	const startTime = Date.now();

	const response = await fetch(getSleeperNFLPlayersUrl());

	if (!response.ok) {
		throw new Error(`Failed to fetch players: ${response.statusText}`);
	}

	const data: Record<string, SleeperPlayer> = await response.json();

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
