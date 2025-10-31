export type Something = {};

export interface NFLPlayer {
	id: string;
	first_name: string;
	last_name: string;
	position: string;
	status: string;
	team: string | null;
	number: number | null;
	age: number | null;
	height: string | null;
	weight: string | null;
	college: string | null;
	years_exp: number | null;
}

export interface SleeperPlayer {
	player_id: string;
	first_name?: string;
	last_name?: string;
	position?: string;
	status?: string;
	team?: string | null;
	number?: number;
	age?: number;
	height?: string;
	weight?: string;
	college?: string;
	years_exp?: number;
	[key: string]: unknown;
}

export interface PaginatedResponse<T> {
	data: T[];
	pagination: {
		page: number;
		limit: number;
		total: number;
		totalPages: number;
	};
}

export interface PlayersQueryParams {
	page?: number;
	limit?: number;
	sort?: string;
	order?: 'asc' | 'desc';
	team?: string;
	position?: string;
	status?: string;
	q?: string;
}
