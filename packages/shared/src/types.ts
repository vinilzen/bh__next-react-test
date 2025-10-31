export type Something = {};

export interface NFLPlayer {
	id: string;
	first_name: string;
	last_name: string;
	position: string;
	status: string;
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
