import { useEffect, useState } from "react";
import AgentDashboard from "../agent/AgentDashboard";

export default function Dashboard() {
  const role = localStorage.getItem("userRole") || "guest";

  if (role === "agent") return <AgentDashboard />;
  if (role === "cashier") return <div>📥 Cashier Dashboard (coming soon)</div>;
  if (role === "manager") return <div>📊 Manager Dashboard (coming soon)</div>;
  if (role === "tech-admin") return <div>🛠️ Tech Admin Dashboard (coming soon)</div>;

  return <div>Unauthorized or no dashboard available.</div>;
}
