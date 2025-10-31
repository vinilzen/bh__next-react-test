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

// Fetch function that calls our API
async function fetchPlayers(
	pageParam: number,
	sorting: SortingState,
): Promise<PaginatedResponse<NFLPlayer>> {
	const response = await fetch(
		`/api/players?page=${pageParam}&limit=${fetchSize}`,
	);

	if (!response.ok) {
		throw new Error("Failed to fetch players");
	}

	return response.json();
}

function InfiniteScrollTable() {
	const tableContainerRef = React.useRef<HTMLDivElement>(null);
	const [sorting, setSorting] = React.useState<SortingState>([]);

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
		],
		[],
	);

	// Use react-query's useInfiniteQuery hook
	const { data, fetchNextPage, isFetching, isLoading } =
		useInfiniteQuery<PaginatedResponse<NFLPlayer>>({
			queryKey: ["players", sorting],
			queryFn: async ({ pageParam = 1 }) => {
				const fetchedData = await fetchPlayers(pageParam as number, sorting);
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

	// Scroll to top of table when sorting changes
	const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
		setSorting(updater);
		if (table.getRowModel().rows.length > 0) {
			rowVirtualizer.scrollToIndex?.(0);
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
		estimateSize: () => 50, // Estimate row height for accurate scrollbar dragging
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

			<div style={{ marginTop: "1rem", fontSize: "14px", color: "#666" }}>
				<p>
					<strong>How it works:</strong> Scroll down to load more players
					automatically. Uses TanStack Table + Query + Virtual for optimal
					performance with large datasets.
				</p>
			</div>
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

