/// <reference types="vitest" />

import type { NextApiRequest, NextApiResponse } from "next";
import type { NFLPlayer, PaginatedResponse } from "@shared/types";

import { describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";

type Query = Record<string, string>;

interface HandlerResult<T> {
	status: number;
	body: T | undefined;
	fetchMock: ReturnType<typeof vi.fn>;
}

function createRequest(query: Query): NextApiRequest {
	return {
		method: "GET",
		query,
		headers: {
			host: "localhost:3000",
		},
	} as unknown as NextApiRequest;
}

function createResponse<T>() {
	let statusCode = 0;
	let jsonPayload: unknown;

	const response = {
		status(code: number) {
			statusCode = code;
			return this;
		},
		json(data: unknown) {
			jsonPayload = data;
			return this;
		},
	} as unknown as NextApiResponse<T>;

	return {
		res: response,
		getStatus: () => statusCode,
		getJson: () => jsonPayload as T,
	};
}

function buildPlayer(overrides: Partial<NFLPlayer>): NFLPlayer {
	return {
		id: "player-id",
		first_name: "First",
		last_name: "Last",
		position: "QB",
		status: "Active",
		team: "GB",
		number: null,
		age: null,
		height: null,
		weight: null,
		college: null,
		years_exp: null,
		...overrides,
	};
}

async function invokeHandler(
	query: Query,
	players: NFLPlayer[],
): Promise<HandlerResult<PaginatedResponse<NFLPlayer> | { error: string }>> {
	vi.resetModules();

	const fetchMock = vi
		.fn<[], Promise<NFLPlayer[]>>()
		.mockResolvedValue(players);

	vi.doMock("../fetchAllPlayers", () => ({
		fetchAllPlayers: fetchMock,
	}));

	const module = await import("../players");
	const handler = module.default;

	const request = createRequest(query);
	const { res, getStatus, getJson } =
		createResponse<PaginatedResponse<NFLPlayer> | { error: string }>();

	await handler(request, res as NextApiResponse<PaginatedResponse<NFLPlayer> | { error: string }>);

	return {
		status: getStatus(),
		body: getJson() as PaginatedResponse<NFLPlayer> | undefined,
		fetchMock: fetchMock as Mock,
	};
}

describe("/api/players handler", () => {
	it("filters players by query, position, team, and status", async () => {
		const players = [
			buildPlayer({
				id: "qb-1",
				first_name: "Aaron",
				last_name: "Rodgers",
				position: "QB",
				status: "Active",
				team: "NYJ",
			}),
			buildPlayer({
				id: "wr-1",
				first_name: "Davante",
				last_name: "Adams",
				position: "WR",
				status: "Active",
				team: "LV",
			}),
			buildPlayer({
				id: "wr-2",
				first_name: "Justin",
				last_name: "Jefferson",
				position: "WR",
				status: "Active",
				team: "MIN",
			}),
			buildPlayer({
				id: "wr-3",
				first_name: "Amari",
				last_name: "Cooper",
				position: "WR",
				status: "Inactive",
				team: "DAL",
			}),
		];

		const result = await invokeHandler(
			{
				q: "dav",
				position: "WR",
				team: "lv",
				status: "Active",
			},
			players,
		);

		expect(result.status).toBe(200);
		expect(result.fetchMock).toHaveBeenCalledTimes(1);
		expect((result.body as PaginatedResponse<NFLPlayer>)?.data.map((player: NFLPlayer) => player.id)).toEqual(["wr-1"]);
	});

	it("sorts players by the requested field and order", async () => {
		const players = [
			buildPlayer({ id: "p1", last_name: "Brown" }),
			buildPlayer({ id: "p2", last_name: "Adams" }),
			buildPlayer({ id: "p3", last_name: "Cooper" }),
		];

		const result = await invokeHandler(
			{
				sort: "last_name",
				order: "desc",
			},
			players,
		);

		expect(result.status).toBe(200);
		expect((result.body as PaginatedResponse<NFLPlayer>)?.data.map((player: NFLPlayer) => player.last_name)).toEqual([
			"Cooper",
			"Brown",
			"Adams",
		]);
	});

	it("paginates players according to page and limit", async () => {
		const players = [
			buildPlayer({ id: "p1" }),
			buildPlayer({ id: "p2" }),
			buildPlayer({ id: "p3" }),
			buildPlayer({ id: "p4" }),
			buildPlayer({ id: "p5" }),
		];

		const result = await invokeHandler(
			{
				page: "2",
				limit: "2",
			},
			players,
		);

		expect(result.status).toBe(200);
		expect((result.body as PaginatedResponse<NFLPlayer>)?.data.map((player: NFLPlayer) => player.id)).toEqual([
			"p3",
			"p4",
		]);
		expect((result.body as PaginatedResponse<NFLPlayer>)?.pagination).toEqual({
			page: 2,
			limit: 2,
			total: 5,
			totalPages: 3,
		});
	});

	it("safely handles SQL injection attempts in search query", async () => {
		const players = [
			buildPlayer({
				id: "p1",
				first_name: "John",
				last_name: "Doe",
			}),
			buildPlayer({
				id: "p2",
				first_name: "Jane",
				last_name: "Smith",
			}),
		];

		// Test various SQL injection patterns
		const sqlInjectionPatterns = [
			"'; DROP TABLE players; --",
			"' OR '1'='1",
			"' UNION SELECT * FROM users --",
			"admin' --",
			"1' AND 1=1",
		];

		for (const pattern of sqlInjectionPatterns) {
			const result = await invokeHandler(
				{
					q: pattern,
				},
				players,
			);

			// Should return 200 OK and not crash
			expect(result.status).toBe(200);
			// Malicious patterns should not match normal player names
			expect((result.body as PaginatedResponse<NFLPlayer>)?.data.length).toBe(0);
		}
	});

	it("safely handles special characters in search query", async () => {
		const players = [
			buildPlayer({
				id: "p1",
				first_name: "John",
				last_name: "O'Brien",
			}),
			buildPlayer({
				id: "p2",
				first_name: "Jean-Paul",
				last_name: "Dupont",
			}),
		];

		const result = await invokeHandler(
			{
				q: "o'b",
			},
			players,
		);

		expect(result.status).toBe(200);
		// Should safely search for names with apostrophes
		expect((result.body as PaginatedResponse<NFLPlayer>)?.data.map((player: NFLPlayer) => player.id)).toEqual(["p1"]);
	});

	it("safely handles regex special characters in search query", async () => {
		const players = [
			buildPlayer({
				id: "p1",
				first_name: "Aaron",
				last_name: "Rogers",
			}),
		];

		const regexPatterns = [".*", ".+", "[a-z]", "(aaron)", "^aaron$"];

		for (const pattern of regexPatterns) {
			const result = await invokeHandler(
				{
					q: pattern,
				},
				players,
			);

			expect(result.status).toBe(200);
			// Regex patterns should be treated as literal strings, not patterns
			expect((result.body as PaginatedResponse<NFLPlayer>)?.data.length).toBe(0);
		}
	});
});
