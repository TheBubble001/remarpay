// src/api/hooks/useUsers.js
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../axios";

export const useUsers = (params = {}) => {
  return useQuery({
    queryKey: ["users", params],
    queryFn: async () => {
      const { data } = await api.get("/accounts/list/", { params });
      return data;
    },
    keepPreviousData: true,
  });
};

export const useCreateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => api.post("/accounts/register/", payload),
    onSuccess: () => qc.invalidateQueries(["users"]),
  });
};

export const useAssignRole = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }) =>
      api.patch(`/accounts/${id}/assign-role/`, payload),
    onSuccess: () => qc.invalidateQueries(["users"]),
  });
};

export const useSuspendUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ user_id, suspend }) =>
      api.post("/accounts/suspend/", { user_id, suspend }),
    onSuccess: () => qc.invalidateQueries(["users"]),
  });
};

export const useResetUser = () => {
  return useMutation({
    mutationFn: (id) => api.post(`/accounts/${id}/reset/`),
  });
};
