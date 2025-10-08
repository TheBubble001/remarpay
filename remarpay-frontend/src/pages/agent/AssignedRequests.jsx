import React from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../api/axios";
import { toast } from "react-toastify";

const AssignedRequests = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch function for React Query
  const fetchAssignedRequests = async () => {
    const res = await api.get("/agent/assigned-requests/");
    return res.data.results;
  };

  // React Query hook
  const { data: requests, isLoading, isError } = useQuery({
    queryKey: ["assignedRequests"],
    queryFn: fetchAssignedRequests,
    staleTime: 1000 * 60, // 1 min cache
    refetchOnWindowFocus: true,
  });

  // Confirm request
  const handleConfirm = async (id) => {
    try {
      await api.patch(`/agent/requests/${id}/confirm/`);
      toast.success("Request confirmed successfully!");

      // Update cache without refetch
      queryClient.setQueryData(["assignedRequests"], (old) =>
        old ? old.filter((req) => req.id !== id) : []
      );
    } catch (error) {
      console.error(error);
      toast.error("Failed to confirm request.");
    }
  };

  if (isLoading) return <div>Loading assigned requests...</div>;
  if (isError) return <div>Error loading assigned requests.</div>;

  return (
    <div className="p-4">
      <h1 className="text-lg font-bold mb-4">Assigned Requests</h1>

      {requests.length === 0 ? (
        <p>No assigned requests found. New requests will show up here automatically.</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-gray-200 dark:bg-gray-700">
              <th className="p-2 border">Receiver</th>
              <th className="p-2 border">Amount</th>
              <th className="p-2 border">Date</th>
              <th className="p-2 border">Actions</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((req) => (
              <tr key={req.id} className="hover:bg-gray-100 dark:hover:bg-gray-800">
                <td className="p-2 border">{req.receiver_name}</td>
                <td className="p-2 border">{req.deposit_amount_dinar} Dinar</td>
                <td className="p-2 border">{new Date(req.created_at).toLocaleString()}</td>
                <td className="p-2 border flex gap-2">
                  {/* View button - shared receipt route */}
                  <button
                    onClick={() => navigate(`/receipt/${req.id}`)}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded"
                  >
                    View
                  </button>

                  {/* Confirm button */}
                  <button
                    onClick={() => handleConfirm(req.id)}
                    className="bg-green-500 hover:bg-green-600 text-white px-3 py-1 rounded"
                  >
                    Confirm
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default AssignedRequests;
