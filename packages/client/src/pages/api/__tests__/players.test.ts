/// <reference types="vitest" />

import type { NextApiRequest, NextApiResponse } from "next";
import type { NFLPlayer, PaginatedResponse } from "@shared/types";

import { describe, expect, it, vi } from "vitest";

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
	let jsonPayload: T | undefined;

	const response = {
		status(code: number) {
			statusCode = code;
			return this;
		},
		json(data: T) {
			jsonPayload = data;
			return this;
		},
	} as unknown as NextApiResponse<T>;

	return {
		res: response,
		getStatus: () => statusCode,
		getJson: () => jsonPayload,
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
): Promise<HandlerResult<PaginatedResponse<NFLPlayer>>> {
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
		createResponse<PaginatedResponse<NFLPlayer>>();

	await handler(request, res);

	return {
		status: getStatus(),
		body: getJson(),
		fetchMock,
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
		expect(result.body?.data.map((player) => player.id)).toEqual(["wr-1"]);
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
		expect(result.body?.data.map((player) => player.last_name)).toEqual([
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
		expect(result.body?.data.map((player) => player.id)).toEqual([
			"p3",
			"p4",
		]);
		expect(result.body?.pagination).toEqual({
			page: 2,
			limit: 2,
			total: 5,
			totalPages: 3,
		});
	});
});
