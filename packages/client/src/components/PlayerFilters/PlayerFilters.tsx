import React from "react";

interface PlayerFiltersProps {
	search: string;
	position: string;
	team: string;
	status: string;
	showFavoritesOnly: boolean;
	onSearchChange: (value: string) => void;
	onPositionChange: (value: string) => void;
	onTeamChange: (value: string) => void;
	onStatusChange: (value: string) => void;
	onShowFavoritesOnlyChange: (value: boolean) => void;
	onClearFilters: () => void;
	hasActiveFilters: boolean;
}

const PlayerFilters: React.FC<PlayerFiltersProps> = ({
	search,
	position,
	team,
	status,
	showFavoritesOnly,
	onSearchChange,
	onPositionChange,
	onTeamChange,
	onStatusChange,
	onShowFavoritesOnlyChange,
	onClearFilters,
	hasActiveFilters,
}) => {
	const [isOpen, setIsOpen] = React.useState(false);

	const inputStyles = {
		width: "100%",
		padding: "0.5rem",
		border: "1px solid #dee2e6",
		borderRadius: "4px",
		fontSize: "14px",
		boxSizing: "border-box" as const,
	};

	const labelStyles = {
		display: "block" as const,
		marginBottom: "0.5rem",
		fontWeight: 500,
		fontSize: "14px",
	};

	return (
		<>
			<style>{`
				/* Desktop View - always show, 4 column grid */
				@media (min-width: 769px) {
					.filter-toggle {
						display: none !important;
					}
					.filters-container {
						display: block !important;
						max-height: none !important;
						overflow: visible !important;
						padding: 1rem !important;
						margin-bottom: 1.5rem !important;
						background-color: #f8f9fa !important;
						border: 1px solid #dee2e6 !important;
						border-radius: 8px !important;
					}
					.filters-grid {
						grid-template-columns: 1fr 1fr 1fr 1fr !important;
					}
					.filter-controls {
						flex-direction: row !important;
						align-items: center !important;
						gap: 1rem !important;
					}
				}

				/* Mobile View - collapsible, 2 column grid */
				@media (max-width: 768px) {
					.filter-toggle {
						display: block !important;
						width: 100%;
						padding: 0.75rem 1rem;
						margin-bottom: 0.5rem;
						background-color: #f8f9fa;
						color: #333;
						border: 1px solid #dee2e6;
						border-radius: 4px;
						cursor: pointer;
						font-size: 14px;
						font-weight: 500;
						transition: all 0.2s ease-in-out;
					}
					.filter-toggle:hover {
						background-color: #e8e8e8;
					}
					.filter-toggle.active {
						background-color: #007bff;
						color: white;
						border-color: #0056b3;
					}
					.filters-container {
						display: block !important;
						max-height: ${isOpen ? "2000px" : "0"} !important;
						overflow: hidden !important;
						transition: max-height 0.3s ease-in-out !important;
						padding: ${isOpen ? "1rem" : "0"} !important;
						margin-bottom: ${isOpen ? "1rem" : "0"} !important;
						background-color: ${isOpen ? "#f8f9fa" : "transparent"} !important;
						border: ${isOpen ? "1px solid #dee2e6" : "none"} !important;
						border-radius: 4px !important;
					}
					.filters-grid {
						grid-template-columns: 1fr 1fr !important;
					}
					.filter-controls {
						flex-direction: column !important;
					}
				}

				/* Small Mobile - 1 column */
				@media (max-width: 480px) {
					.filters-grid {
						grid-template-columns: 1fr !important;
					}
				}
			`}</style>

			{/* Mobile Toggle Button */}
			<button
				className={`filter-toggle ${isOpen ? "active" : ""}`}
				onClick={() => setIsOpen(!isOpen)}
				style={{ display: "none" }}
			>
				{isOpen ? "▼ Hide Filters" : "▶ Show Filters"} {hasActiveFilters && `(${[search, position, status, team].filter(Boolean).length})`}
			</button>

			{/* Filters Container */}
			<div className="filters-container">
				{/* Filter Grid - Responsive layout */}
				<div
					className="filters-grid"
					style={{
						display: "grid",
						gap: "1rem",
						marginBottom: "1rem",
					}}
				>
					{/* Search Input */}
					<div>
						<label style={labelStyles}>Search</label>
						<input
							type="text"
							placeholder="Search by name..."
							value={search}
							onChange={(e) => onSearchChange(e.target.value)}
							style={inputStyles}
						/>
					</div>

					{/* Position Select */}
					<div>
						<label style={labelStyles}>Position</label>
						<select
							value={position}
							onChange={(e) => onPositionChange(e.target.value)}
							style={inputStyles}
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

					{/* Status Select */}
					<div>
						<label style={labelStyles}>Status</label>
						<select
							value={status}
							onChange={(e) => onStatusChange(e.target.value)}
							style={inputStyles}
						>
							<option value="">All Statuses</option>
							<option value="Active">Active</option>
							<option value="Inactive">Inactive</option>
						</select>
					</div>

					{/* Team Input */}
					<div>
						<label style={labelStyles}>Team</label>
						<input
							type="text"
							placeholder="Filter by team..."
							value={team}
							onChange={(e) => onTeamChange(e.target.value)}
							style={inputStyles}
						/>
					</div>
				</div>

				{/* Clear Filters Button and Favorites Checkbox */}
				<div
					className="filter-controls"
					style={{
						display: "flex",
						gap: "1rem",
						flexWrap: "wrap",
						alignItems: "center",
					}}
				>
					{hasActiveFilters && (
						<button
							onClick={onClearFilters}
							style={{
								padding: "0.5rem 1rem",
								backgroundColor: "#e7e7e7",
								border: "1px solid #ccc",
								borderRadius: "4px",
								cursor: "pointer",
								fontSize: "14px",
								fontWeight: 500,
								transition: "background-color 0.2s",
								whiteSpace: "nowrap",
							}}
							onMouseEnter={(e) => {
								e.currentTarget.style.backgroundColor = "#d0d0d0";
							}}
							onMouseLeave={(e) => {
								e.currentTarget.style.backgroundColor = "#e7e7e7";
							}}
						>
							Clear Filters
						</button>
					)}

					<div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
						<input
							type="checkbox"
							id="favoritesOnly"
							checked={showFavoritesOnly}
							onChange={(e) => {
								onShowFavoritesOnlyChange(e.target.checked);
							}}
							style={{
								cursor: "pointer",
								width: "18px",
								height: "18px",
								margin: 0,
							}}
						/>
						<label
							htmlFor="favoritesOnly"
							style={{
								cursor: "pointer",
								fontWeight: 500,
								fontSize: "14px",
								userSelect: "none",
								margin: 0,
								whiteSpace: "nowrap",
							}}
						>
							★ Show Favorites Only
						</label>
					</div>
				</div>
			</div>
		</>
	);
};

export default PlayerFilters;

