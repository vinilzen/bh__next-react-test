export const API_CONFIG = {
	SLEEPER_API_BASE_URL: "https://api.sleeper.app/v1",
	SLEEPER_NFL_PLAYERS_ENDPOINT: "/players/nfl",
} as const;

export const getSleeperNFLPlayersUrl = () => 
	`${API_CONFIG.SLEEPER_API_BASE_URL}${API_CONFIG.SLEEPER_NFL_PLAYERS_ENDPOINT}`;

