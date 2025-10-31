import type { NFLPlayer, PaginatedResponse } from "@shared/types";
import { useCallback, useEffect, useState, useTransition, useOptimistic } from "react";

// Shared styles
const styles = {
	tableHeader: {
		padding: "0.75rem",
		textAlign: "left" as const,
		width: "25%",
	},
	tableCell: {
		padding: "0.75rem",
	},
	button: (disabled: boolean) => ({
		padding: "0.5rem 1rem",
		cursor: disabled ? "not-allowed" : "pointer",
		opacity: disabled ? 0.5 : 1,
	}),
};

export default function Home() {
	const [players, setPlayers] = useState<NFLPlayer[]>([]);
	const [pagination, setPagination] = useState({
		page: 1,
		limit: 10,
		total: 0,
		totalPages: 0,
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	
	// ✨ NEW React 19: useTransition for non-blocking state updates
	// Provides isPending state for better UX during pagination
	const [isPending, startTransition] = useTransition();
	
	// ✨ NEW React 19: useOptimistic for optimistic UI updates
	// Shows the next page number immediately before data loads
	const [optimisticPage, setOptimisticPage] = useOptimistic(pagination.page);

	const fetchPlayers = useCallback(async (page: number, limit: number) => {
		try {
			setLoading(true);
			setError(null);

			const response = await fetch(`/api/players?page=${page}&limit=${limit}`);

			if (!response.ok) {
				throw new Error("Failed to fetch players");
			}

			const data: PaginatedResponse<NFLPlayer> = await response.json();

			setPlayers(data.data);
			setPagination(data.pagination);
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(false);
		}
	}, []);

	useEffect(() => {
		fetchPlayers(pagination.page, pagination.limit);
	}, [pagination.page, pagination.limit, fetchPlayers]);

	// Enhanced with React 19 features
	const handlePrevPage = () => {
		if (pagination.page > 1) {
			const nextPage = pagination.page - 1;
			// Use transition to make the update non-blocking
			startTransition(() => {
				// Optimistically update the page number (must be inside transition)
				setOptimisticPage(nextPage);
				setPagination((prev) => ({ ...prev, page: nextPage }));
			});
		}
	};

	const handleNextPage = () => {
		if (pagination.page < pagination.totalPages) {
			const nextPage = pagination.page + 1;
			// Use transition to make the update non-blocking
			startTransition(() => {
				// Optimistically update the page number (must be inside transition)
				setOptimisticPage(nextPage);
				setPagination((prev) => ({ ...prev, page: nextPage }));
			});
		}
	};

	if (loading) {
		return (
			<div style={{ padding: "2rem", textAlign: "center" }}>
				<h1>NFL Players</h1>
				<p>Loading players...</p>
			</div>
		);
	}

	if (error) {
		return (
			<div style={{ padding: "2rem", textAlign: "center" }}>
				<h1>NFL Players</h1>
				<p style={{ color: "red" }}>Error: {error}</p>
			</div>
		);
	}

	return (
		<div style={{ padding: "2rem", maxWidth: "1200px", margin: "0 auto"}}>
			<h1>NFL Players</h1>

			<div style={{ marginBottom: "1rem", padding: "1rem", backgroundColor: "#f0f7ff", borderRadius: "8px", border: "1px solid #b3d9ff" }}>
				<p style={{ margin: 0 }}>
					<strong>📋 View Options:</strong>{" "}
					<a href="/infinite" style={{ color: "#0066cc", textDecoration: "underline" }}>
						Try Infinite Scroll Version
					</a>
					{" "}- Load thousands of players with virtual scrolling
				</p>
			</div>

			<div style={{ marginBottom: "1rem" }}>
				<p>
					Showing {players.length} players (Page {optimisticPage} of{" "}
					{pagination.totalPages})
					{isPending && " ⏳"}
					<br />
					Total players: {pagination.total}
				</p>
			</div>

			<table
				style={{
					width: "100%",
					borderCollapse: "collapse",
					marginBottom: "1rem",
					tableLayout: "fixed",
					// Show visual feedback during transitions
					opacity: isPending ? 0.6 : 1,
					transition: "opacity 0.2s",
				}}
			>
				<thead>
					<tr
						style={{
							backgroundColor: "#f5f5f5",
							borderBottom: "2px solid #ddd",
						}}
					>
						<th style={styles.tableHeader}>
							First Name
						</th>
						<th style={styles.tableHeader}>Last Name</th>
						<th style={styles.tableHeader}>Position</th>
						<th style={styles.tableHeader}>Status</th>
					</tr>
				</thead>
				<tbody>
					{players.map((player) => (
						<tr key={player.id} style={{ borderBottom: "1px solid #eee" }}>
							<td style={styles.tableCell}>{player.first_name}</td>
							<td style={styles.tableCell}>{player.last_name}</td>
							<td style={styles.tableCell}>{player.position}</td>
							<td style={styles.tableCell}>{player.status}</td>
						</tr>
					))}
				</tbody>
			</table>

			<div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
				<button
					type="button"
					onClick={handlePrevPage}
					disabled={pagination.page === 1 || isPending}
					style={styles.button(pagination.page === 1 || isPending)}
				>
					Previous
				</button>

				<span>
					Page {optimisticPage} of {pagination.totalPages}
					{isPending && " ⏳"}
				</span>

				<button
					type="button"
					onClick={handleNextPage}
					disabled={pagination.page === pagination.totalPages || isPending}
					style={styles.button(pagination.page === pagination.totalPages || isPending)}
				>
					Next
				</button>
			</div>
		</div>
	);
}
