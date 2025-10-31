import React from "react";
import type { NFLPlayer } from "@shared/types";

interface PlayerDetailProps {
	player: NFLPlayer;
	onClose: () => void;
}

const PlayerDetail: React.FC<PlayerDetailProps> = ({ player, onClose }) => {
	return (
		<>
			{/* Overlay */}
			<div
				onClick={onClose}
				style={{
					position: "fixed",
					top: 0,
					left: 0,
					right: 0,
					bottom: 0,
					backgroundColor: "rgba(0, 0, 0, 0.5)",
					zIndex: 999,
				}}
			/>

			{/* Modal */}
			<div
				style={{
					position: "fixed",
					top: "50%",
					left: "50%",
					transform: "translate(-50%, -50%)",
					backgroundColor: "white",
					borderRadius: "8px",
					boxShadow: "0 4px 20px rgba(0, 0, 0, 0.15)",
					zIndex: 1000,
					width: "90%",
					maxWidth: "600px",
					maxHeight: "80vh",
					overflowY: "auto",
				}}
			>
				{/* Header */}
				<div
					style={{
						display: "flex",
						justifyContent: "space-between",
						alignItems: "center",
						padding: "1.5rem",
						borderBottom: "1px solid #e0e0e0",
						position: "sticky",
						top: 0,
						backgroundColor: "white",
					}}
				>
					<h2 style={{ margin: 0, fontSize: "1.5rem" }}>
						{player.first_name} {player.last_name}
					</h2>
					<button
						onClick={onClose}
						style={{
							background: "none",
							border: "none",
							fontSize: "1.5rem",
							cursor: "pointer",
							color: "#666",
							padding: 0,
							width: "30px",
							height: "30px",
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
						}}
						title="Close"
					>
						✕
					</button>
				</div>

				{/* Content */}
				<div style={{ padding: "1.5rem" }}>
					{/* Player Position and ID */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "1rem",
							marginBottom: "2rem",
						}}
					>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								POSITION
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.position || "N/A"}
							</p>
						</div>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								PLAYER ID
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.id}
							</p>
						</div>
					</div>

					{/* Team and Number */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "1rem",
							marginBottom: "2rem",
						}}
					>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								TEAM
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.team || "N/A"}
							</p>
						</div>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								JERSEY NUMBER
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.number || "N/A"}
							</p>
						</div>
					</div>

					{/* Status and Age */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "1rem",
							marginBottom: "2rem",
						}}
					>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								STATUS
							</label>
							<p
								style={{
									margin: "0.5rem 0 0 0",
									fontSize: "16px",
									fontWeight: 500,
									color: player.status === "Active" ? "#28a745" : "#dc3545",
								}}
							>
								{player.status || "N/A"}
							</p>
						</div>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								AGE
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.age || "N/A"}
							</p>
						</div>
					</div>

					{/* Physical Attributes */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "1rem",
							marginBottom: "2rem",
						}}
					>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								HEIGHT
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.height || "N/A"}
							</p>
						</div>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								WEIGHT
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.weight || "N/A"}
							</p>
						</div>
					</div>

					{/* Education and Experience */}
					<div
						style={{
							display: "grid",
							gridTemplateColumns: "1fr 1fr",
							gap: "1rem",
							marginBottom: "2rem",
						}}
					>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								COLLEGE
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.college || "N/A"}
							</p>
						</div>
						<div>
							<label style={{ fontSize: "12px", color: "#666", fontWeight: 600 }}>
								YEARS EXPERIENCE
							</label>
							<p style={{ margin: "0.5rem 0 0 0", fontSize: "16px", fontWeight: 500 }}>
								{player.years_exp !== null ? `${player.years_exp} years` : "N/A"}
							</p>
						</div>
					</div>
				</div>

				{/* Footer */}
				<div
					style={{
						padding: "1rem 1.5rem",
						borderTop: "1px solid #e0e0e0",
						display: "flex",
						gap: "1rem",
						justifyContent: "flex-end",
					}}
				>
					<button
						onClick={onClose}
						style={{
							padding: "0.5rem 1.5rem",
							backgroundColor: "#007bff",
							color: "white",
							border: "none",
							borderRadius: "4px",
							cursor: "pointer",
							fontSize: "14px",
							fontWeight: 500,
						}}
					>
						Close
					</button>
				</div>
			</div>
		</>
	);
};

export default PlayerDetail;
