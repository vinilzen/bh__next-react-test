import type { NextApiRequest, NextApiResponse } from "next";

// In-memory storage for favorite player IDs
const favorites = new Set<string>();

export default function handler(
	req: NextApiRequest,
	res: NextApiResponse<any>,
) {
	if (req.method === "GET") {
		// Return all favorites
		return res.status(200).json({
			favorites: Array.from(favorites),
		});
	}

	if (req.method === "POST") {
		// Add a player to favorites
		const { playerId } = req.body;

		if (!playerId) {
			return res.status(400).json({ error: "playerId is required" });
		}

		favorites.add(playerId);
		return res.status(201).json({
			favorites: Array.from(favorites),
			added: playerId,
		});
	}

	if (req.method === "DELETE") {
		// Remove a player from favorites
		const { id } = req.query;

		if (!id) {
			return res.status(400).json({ error: "id is required" });
		}

		const playerId = Array.isArray(id) ? id[0] : id;
		favorites.delete(playerId);

		return res.status(200).json({
			favorites: Array.from(favorites),
			removed: playerId,
		});
	}

	return res.status(405).json({ error: "Method not allowed" });
}
