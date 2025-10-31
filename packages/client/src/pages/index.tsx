import React from "react";
import {
	ColumnDef,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	OnChangeFn,
	Row,
	SortingState,
	useReactTable,
} from "@tanstack/react-table";
import {
	keepPreviousData,
	QueryClient,
	QueryClientProvider,
	useInfiniteQuery,
} from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { NFLPlayer, PaginatedResponse } from "@shared/types";
import PlayerDetail from "../components/PlayerDetail/PlayerDetail";
import PlayerFilters from "../components/PlayerFilters/PlayerFilters";

const fetchSize = 50;

// Fetch function that calls our API with filters and search
async function fetchPlayers(
	pageParam: number,
	sorting: SortingState,
	search: string,
	position: string,
	team: string,
	status: string,
	showFavoritesOnly: boolean,
): Promise<PaginatedResponse<NFLPlayer>> {
	const params = new URLSearchParams({
		page: String(pageParam),
		limit: String(fetchSize),
	});

	if (search) params.append("q", search);
	if (position) params.append("position", position);
	if (team) params.append("team", team);
	if (status) params.append("status", status);

	// Add sorting parameters
	if (sorting.length > 0) {
		const sortColumn = sorting[0];
		params.append("sort", sortColumn.id);
		params.append("order", sortColumn.desc ? "desc" : "asc");
	}

	if (showFavoritesOnly) params.append("favoriteOnly", "true");

	const response = await fetch(`/api/players?${params.toString()}`);

	if (!response.ok) {
		throw new Error("Failed to fetch players");
	}

	return response.json();
}

function InfiniteScrollTable() {
	const tableContainerRef = React.useRef<HTMLDivElement>(null);
	const [sorting, setSorting] = React.useState<SortingState>([]);
	const [search, setSearch] = React.useState("");
	const [position, setPosition] = React.useState("");
	const [team, setTeam] = React.useState("");
	const [status, setStatus] = React.useState("");
	const [debouncedSearch, setDebouncedSearch] = React.useState("");
	const [showFavoritesOnly, setShowFavoritesOnly] = React.useState(false);
	const [favorites, setFavorites] = React.useState<Set<string>>(new Set());
	const [selectedPlayer, setSelectedPlayer] = React.useState<NFLPlayer | null>(null);

	// Load favorites on mount
	React.useEffect(() => {
		const loadFavorites = async () => {
			try {
				const response = await fetch("/api/favorites");
				if (response.ok) {
					const data = await response.json();
					setFavorites(new Set(data.favorites));
				}
			} catch (error) {
				console.error("Failed to load favorites:", error);
			}
		};
		loadFavorites();
	}, []);

	// Debounce search input
	React.useEffect(() => {
		const timer = setTimeout(() => {
			setDebouncedSearch(search);
		}, 300);

		return () => clearTimeout(timer);
	}, [search]);

	// Toggle favorite
	const toggleFavorite = async (playerId: string) => {
		try {
			if (favorites.has(playerId)) {
				const response = await fetch(`/api/favorites?id=${playerId}`, {
					method: "DELETE",
				});
				if (response.ok) {
					const newFavorites = new Set(favorites);
					newFavorites.delete(playerId);
					setFavorites(newFavorites);
				}
			} else {
				const response = await fetch("/api/favorites", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ playerId }),
				});
				if (response.ok) {
					const newFavorites = new Set(favorites);
					newFavorites.add(playerId);
					setFavorites(newFavorites);
				}
			}
		} catch (error) {
			console.error("Failed to toggle favorite:", error);
		}
	};

	const columns = React.useMemo<ColumnDef<NFLPlayer>[]>(
		() => [
			{
				accessorKey: "id",
				header: "ID",
				size: 80,
			},
			{
				accessorKey: "first_name",
				header: "First Name",
				cell: (info) => info.getValue(),
			},
			{
				accessorKey: "last_name",
				header: "Last Name",
				cell: (info) => info.getValue(),
			},
			{
				accessorKey: "position",
				header: "Position",
				size: 100,
			},
			{
				accessorKey: "status",
				header: "Status",
				size: 100,
			},
			{
				accessorKey: "team",
				header: "Team",
				size: 80,
			},
			{
				id: "favorite",
				accessorKey: "id",
				header: "★",
				size: 50,
				cell: (info) => {
					const playerId = info.getValue() as string;
					const isFavorite = favorites.has(playerId);
					return (
						<button
							onClick={(e) => {
								e.stopPropagation();
								toggleFavorite(playerId);
							}}
							style={{
								background: "none",
								border: "none",
								cursor: "pointer",
								fontSize: "clamp(12px, 3vw, 16px)",
								padding: 0,
								lineHeight: 1,
								display: "flex",
								alignItems: "center",
								justifyContent: "center",
							}}
						>
							{isFavorite ? "★" : "☆"}
						</button>
					);
				},
			},
		],
		[favorites],
	);

	const queryClient = React.useRef(new QueryClient());

	// Use react-query's useInfiniteQuery hook
	const { data, fetchNextPage, isFetching, isLoading } =
		useInfiniteQuery<PaginatedResponse<NFLPlayer>>({
			queryKey: ["players", sorting, debouncedSearch, position, team, status, showFavoritesOnly],
			queryFn: async ({ pageParam = 1 }) => {
				const fetchedData = await fetchPlayers(
					pageParam as number,
					sorting,
					debouncedSearch,
					position,
					team,
					status,
					showFavoritesOnly,
				);
				return fetchedData;
			},
			initialPageParam: 1,
			getNextPageParam: (_lastGroup, groups) => {
				const lastPage = groups[groups.length - 1];
				if (
					lastPage.pagination.page < lastPage.pagination.totalPages
				) {
					return lastPage.pagination.page + 1;
				}
				return undefined;
			},
			refetchOnWindowFocus: false,
			placeholderData: keepPreviousData,
		});

	// Flatten the array of arrays from the useInfiniteQuery hook
	const flatData = React.useMemo(
		() => data?.pages?.flatMap((page) => page.data) ?? [],
		[data],
	);
	const totalDBRowCount = data?.pages?.[0]?.pagination?.total ?? 0;
	const totalFetched = flatData.length;

	// Called on scroll to fetch more data as the user scrolls
	const fetchMoreOnBottomReached = React.useCallback(
		(containerRefElement?: HTMLDivElement | null) => {
			if (containerRefElement) {
				const { scrollHeight, scrollTop, clientHeight } = containerRefElement;
				// Once the user has scrolled within 500px of the bottom of the table, fetch more data
				if (
					scrollHeight - scrollTop - clientHeight < 500 &&
					!isFetching &&
					totalFetched < totalDBRowCount
				) {
					fetchNextPage();
				}
			}
		},
		[fetchNextPage, isFetching, totalFetched, totalDBRowCount],
	);

	// Check on mount and after a fetch to see if we need to fetch more data
	React.useEffect(() => {
		fetchMoreOnBottomReached(tableContainerRef.current);
	}, [fetchMoreOnBottomReached]);

	const table = useReactTable({
		data: flatData,
		columns,
		state: {
			sorting,
		},
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
		manualSorting: true,
		debugTable: false,
	});

	// Handle sorting change and reset pagination
	const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
		setSorting(updater);
		// Reset scroll to top
		if (table.getRowModel().rows.length > 0 && tableContainerRef.current) {
			tableContainerRef.current.scrollTop = 0;
		}
	};

	// Set the sorting change handler
	table.setOptions((prev) => ({
		...prev,
		onSortingChange: handleSortingChange,
	}));

	const { rows } = table.getRowModel();

	const rowVirtualizer = useVirtualizer({
		count: rows.length,
		estimateSize: () => 50,
		getScrollElement: () => tableContainerRef.current,
		measureElement:
			typeof window !== "undefined" &&
			navigator.userAgent.indexOf("Firefox") === -1
				? (element) => element?.getBoundingClientRect().height
				: undefined,
		overscan: 10,
	});

	const hasActiveFilters = !!(search || position || status || team);

	const handleClearFilters = () => {
		setSearch("");
		setPosition("");
		setStatus("");
		setTeam("");
	};

	if (isLoading) {
		return (
			<div style={{ padding: "2rem", textAlign: "center" }}>
				<h1>Loading NFL Players...</h1>
			</div>
		);
	}

	return (
		<div
			data-table-container
			style={{
				padding: "clamp(0.75rem, 5vw, 2rem)",
				maxWidth: "1400px",
				margin: "0 auto",
				display: "flex",
				flexDirection: "column",
				height: "100vh",
			}}
		>
			<h1 style={{ marginBottom: "clamp(0.75rem, 3vw, 1rem)" }}>
				NFL Players - Infinite Scroll
			</h1>

			<PlayerFilters
				search={search}
				position={position}
				team={team}
				status={status}
				showFavoritesOnly={showFavoritesOnly}
				onSearchChange={setSearch}
				onPositionChange={setPosition}
				onTeamChange={setTeam}
				onStatusChange={setStatus}
				onShowFavoritesOnlyChange={setShowFavoritesOnly}
				onClearFilters={handleClearFilters}
				hasActiveFilters={hasActiveFilters}
			/>

			<p style={{ marginBottom: "1rem", color: "#666" }}>
				<strong>
					{flatData.length} of {totalDBRowCount} rows loaded
				</strong>
				{isFetching && " • Loading more..."}
			</p>

			<div
				ref={tableContainerRef}
				onScroll={(e) => fetchMoreOnBottomReached(e.currentTarget)}
				style={{
					overflow: "auto",
					position: "relative",
					flex: 1,
					minHeight: 0,
					border: "1px solid #ddd",
					borderRadius: "8px",
				}}
				data-testid="player-table-container"
				data-table-container
			>
				<table
					style={{
						display: "grid",
						width: "100%",
					}}
				>
					<thead
						style={{
							display: "grid",
							position: "sticky",
							top: 0,
							zIndex: 1,
							backgroundColor: "#f8f9fa",
							borderBottom: "2px solid #dee2e6",
						}}
					>
						{table.getHeaderGroups().map((headerGroup) => (
							<tr
								key={headerGroup.id}
								style={{ display: "flex", width: "100%" }}
							>
								{headerGroup.headers.map((header) => {
									return (
										<th
											key={header.id}
											style={{
												display: "flex",
												width: header.getSize(),
												padding: "clamp(12px, 2vw, 16px) clamp(8px, 1vw, 12px)",
												fontWeight: 600,
												textAlign: "left",
												borderRight: "1px solid #dee2e6",
											}}
										>
											<div
												{...{
													className: header.column.getCanSort()
														? "cursor-pointer select-none"
														: "",
													onClick: header.column.getToggleSortingHandler(),
													style: {
														cursor: header.column.getCanSort()
															? "pointer"
															: "default",
														userSelect: "none",
													},
												}}
											>
												{flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
												{{
													asc: " 🔼",
													desc: " 🔽",
												}[header.column.getIsSorted() as string] ?? null}
											</div>
										</th>
									);
								})}
							</tr>
						))}
					</thead>
					<tbody
						style={{
							display: "grid",
							height: `${rowVirtualizer.getTotalSize()}px`,
							position: "relative",
						}}
					>
						{rowVirtualizer.getVirtualItems().map((virtualRow) => {
							const row = rows[virtualRow.index] as Row<NFLPlayer>;
							return (
								<tr
									data-index={virtualRow.index}
									ref={(node) => rowVirtualizer.measureElement(node)}
									key={row.id}
									onClick={(e) => {
										setSelectedPlayer(row.original)
									}}
									style={{
										display: "flex",
										position: "absolute",
										transform: `translateY(${virtualRow.start}px)`,
										width: "100%",
										backgroundColor:
											virtualRow.index % 2 === 0 ? "#ffffff" : "#f8f9fa",
										cursor: "pointer",
										transition: "background-color 0.2s",
									}}
									onMouseEnter={(e) => {
										e.currentTarget.style.backgroundColor = "#e8f4f8";
									}}
									onMouseLeave={(e) => {
										e.currentTarget.style.backgroundColor =
											virtualRow.index % 2 === 0 ? "#ffffff" : "#f8f9fa";
									}}
								>
									{row.getVisibleCells().map((cell) => {
										return (
											<td
												key={cell.id}
												style={{
													display: "flex",
													width: cell.column.getSize(),
													padding: "clamp(8px, 1vw, 12px) clamp(4px, 0.5vw, 6px)",
													borderRight: "1px solid #dee2e6",
													borderBottom: "1px solid #dee2e6",
													overflow: "hidden",
													textOverflow: "ellipsis",
													whiteSpace: "nowrap",
												}}
											>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext(),
												)}
											</td>
										);
									})}
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{isFetching && (
				<div style={{ padding: "1rem", textAlign: "center", color: "#666" }}>
					<strong>Fetching More...</strong>
				</div>
			)}

			{selectedPlayer && (
				<PlayerDetail
					player={selectedPlayer}
					onClose={() => setSelectedPlayer(null)}
				/>
			)}
		</div>
	);
}

// Create a QueryClient instance
const queryClient = new QueryClient();

export default function InfiniteScrollPage() {
	return (
		<QueryClientProvider client={queryClient}>
			<InfiniteScrollTable />
		</QueryClientProvider>
	);
}

