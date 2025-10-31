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
								e.preventDefault();
								toggleFavorite(playerId);
							}}
							style={{
								background: "none",
								border: "none",
								cursor: "pointer",
								fontSize: "20px",
								padding: 0,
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

	if (isLoading) {
		return (
			<div style={{ padding: "2rem", textAlign: "center" }}>
				<h1>Loading NFL Players...</h1>
			</div>
		);
	}

	return (
		<div style={{ padding: "2rem", maxWidth: "1400px", margin: "0 auto" }}>
			<div style={{ marginBottom: "1rem" }}>
				<a href="/" style={{ color: "#0066cc", textDecoration: "underline", fontSize: "14px" }}>
					← Back to Paginated View
				</a>
			</div>
			<h1 style={{ marginBottom: "1rem" }}>NFL Players - Infinite Scroll</h1>

			<div style={{ marginBottom: "1.5rem", padding: "1rem", backgroundColor: "#f8f9fa", borderRadius: "8px", border: "1px solid #dee2e6" }}>
				<div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "1rem", marginBottom: "1rem" }}>
					<div>
						<label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500, fontSize: "14px" }}>
							Search
						</label>
						<input
							type="text"
							placeholder="Search by name..."
							value={search}
							onChange={(e) => setSearch(e.target.value)}
							style={{
								width: "100%",
								padding: "0.5rem",
								border: "1px solid #dee2e6",
								borderRadius: "4px",
								fontSize: "14px",
								boxSizing: "border-box",
							}}
						/>
					</div>

					<div>
						<label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500, fontSize: "14px" }}>
							Position
						</label>
						<select
							value={position}
							onChange={(e) => setPosition(e.target.value)}
							style={{
								width: "100%",
								padding: "0.5rem",
								border: "1px solid #dee2e6",
								borderRadius: "4px",
								fontSize: "14px",
								boxSizing: "border-box",
							}}
						>
							<option value="">All Positions</option>
							<option value="QB">QB</option>
							<option value="RB">RB</option>
							<option value="WR">WR</option>
							<option value="TE">TE</option>
							<option value="K">K</option>
							<option value="DEF">DEF</option>
							<option value="OL">OL</option>
							<option value="DL">DL</option>
							<option value="LB">LB</option>
							<option value="DB">DB</option>
						</select>
					</div>

					<div>
						<label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500, fontSize: "14px" }}>
							Status
						</label>
						<select
							value={status}
							onChange={(e) => setStatus(e.target.value)}
							style={{
								width: "100%",
								padding: "0.5rem",
								border: "1px solid #dee2e6",
								borderRadius: "4px",
								fontSize: "14px",
								boxSizing: "border-box",
							}}
						>
							<option value="">All Statuses</option>
							<option value="Active">Active</option>
							<option value="Inactive">Inactive</option>
						</select>
					</div>

					<div>
						<label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 500, fontSize: "14px" }}>
							Team
						</label>
						<input
							type="text"
							placeholder="Filter by team..."
							value={team}
							onChange={(e) => setTeam(e.target.value)}
							style={{
								width: "100%",
								padding: "0.5rem",
								border: "1px solid #dee2e6",
								borderRadius: "4px",
								fontSize: "14px",
								boxSizing: "border-box",
							}}
						/>
					</div>
				</div>

				{(search || position || status || team) && (
					<button
						onClick={() => {
							setSearch("");
							setPosition("");
							setStatus("");
							setTeam("");
						}}
						style={{
							padding: "0.5rem 1rem",
							backgroundColor: "#e7e7e7",
							border: "1px solid #ccc",
							borderRadius: "4px",
							cursor: "pointer",
							fontSize: "14px",
						}}
					>
						Clear Filters
					</button>
				)}

				<div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: "1rem" }}>
					<input
						type="checkbox"
						id="favoritesOnly"
						checked={showFavoritesOnly}
						onChange={(e) => setShowFavoritesOnly(e.target.checked)}
						style={{
							cursor: "pointer",
							width: "18px",
							height: "18px",
						}}
					/>
					<label
						htmlFor="favoritesOnly"
						style={{
							cursor: "pointer",
							fontWeight: 500,
							fontSize: "14px",
							userSelect: "none",
						}}
					>
						★ Show Favorites Only
					</label>
				</div>
			</div>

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
					height: "600px",
					border: "1px solid #ddd",
					borderRadius: "8px",
				}}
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
												padding: "12px 8px",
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
									style={{
										display: "flex",
										position: "absolute",
										transform: `translateY(${virtualRow.start}px)`,
										width: "100%",
										backgroundColor:
											virtualRow.index % 2 === 0 ? "#ffffff" : "#f8f9fa",
									}}
								>
									{row.getVisibleCells().map((cell) => {
										return (
											<td
												key={cell.id}
												style={{
													display: "flex",
													width: cell.column.getSize(),
													padding: "8px",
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

