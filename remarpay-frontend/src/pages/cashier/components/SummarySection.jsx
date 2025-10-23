// src/pages/cashier/components/SummarySection.jsx
import DashboardCard from "../../../components/DashboardCard";
import { FaHourglassHalf, FaTimesCircle, FaCheckCircle, FaGlobe } from "react-icons/fa";

export default function SummarySection() {
  const summaryData = [
    { title: "Total Requests", value: 124, color: "#15803d", icon: <FaGlobe /> },
    { title: "Pending Payments", value: 32, color: "#ca8a04", icon: <FaHourglassHalf /> },
    { title: "Successful", value: 85, color: "#16a34a", icon: <FaCheckCircle /> },
    { title: "Cancelled", value: 7, color: "#dc2626", icon: <FaTimesCircle /> },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
      {summaryData.map((item, index) => (
        <DashboardCard
          key={item.title}
          title={item.title}
          value={item.value}
          color={item.color}
          icon={item.icon}
          index={index}
        />
      ))}
    </div>
  );
}
