import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api';
import toast from 'react-hot-toast';

// ── Factories ────────────────────────────────────────────────────
export const useFactories = (params = {}) =>
  useQuery({
    queryKey: ['factories', params],
    queryFn:  () => api.get('/factories', { params }).then(r => r.data.data),
    staleTime: 1000 * 60 * 5,
  });

export const useFactory = (id) =>
  useQuery({
    queryKey: ['factory', id],
    queryFn:  () => api.get(`/factories/${id}`).then(r => r.data.data),
    enabled:  !!id,
  });

// ── Countries / Reference ────────────────────────────────────────
export const useCountries = () =>
  useQuery({
    queryKey: ['countries'],
    queryFn:  () => api.get('/countries').then(r => r.data.data),
    staleTime: Infinity,
  });

export const useCountriesByRegion = () =>
  useQuery({
    queryKey: ['countries-regions'],
    queryFn:  () => api.get('/countries/regions').then(r => r.data.data),
    staleTime: Infinity,
  });

export const useSectors = () =>
  useQuery({
    queryKey: ['sectors'],
    queryFn:  () => api.get('/sectors').then(r => r.data.data),
    staleTime: Infinity,
  });

// ── Member ───────────────────────────────────────────────────────
export const useMemberProfile = () =>
  useQuery({
    queryKey: ['member-profile'],
    queryFn:  () => api.get('/member/profile').then(r => r.data.data),
  });

export const useMemberInvestment = () =>
  useQuery({
    queryKey: ['member-investment'],
    queryFn:  () => api.get('/member/investment').then(r => r.data.data),
  });

export const usePaymentHistory = () =>
  useQuery({
    queryKey: ['payment-history'],
    queryFn:  () => api.get('/payments/history').then(r => r.data.data),
  });

// ── Agent ────────────────────────────────────────────────────────
export const useAgentProfile = () =>
  useQuery({
    queryKey: ['agent-profile'],
    queryFn:  () => api.get('/agent/profile').then(r => r.data.data),
  });

export const useAgentMembers = () =>
  useQuery({
    queryKey: ['agent-members'],
    queryFn:  () => api.get('/agent/members').then(r => r.data.data),
  });

export const useAgentCommissions = () =>
  useQuery({
    queryKey: ['agent-commissions'],
    queryFn:  () => api.get('/agent/commissions').then(r => r.data.data),
  });

// ── Admin ─────────────────────────────────────────────────────────
export const useAdminOverview = () =>
  useQuery({
    queryKey: ['admin-overview'],
    queryFn:  () => api.get('/admin/overview').then(r => r.data.data),
    refetchInterval: 30000,
  });

export const useAdminMembers = (params = {}) =>
  useQuery({
    queryKey: ['admin-members', params],
    queryFn:  () => api.get('/admin/members', { params }).then(r => r.data.data),
  });

export const useAdminAgents = () =>
  useQuery({
    queryKey: ['admin-agents'],
    queryFn:  () => api.get('/admin/agents').then(r => r.data.data),
  });

// ── Mutations ────────────────────────────────────────────────────
export const useInitiatePayment = () => {
  return useMutation({
    mutationFn: (payload) => api.post('/payments/initiate', payload).then(r => r.data.data),
    onError: (err) => toast.error(err.response?.data?.message || 'Payment failed.'),
  });
};

export const useUpdateMemberStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/members/${id}/status`, { status }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-members'] }); toast.success('Status updated.'); },
    onError:   (err) => toast.error(err.response?.data?.message || 'Update failed.'),
  });
};

export const useCreateFactory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload) => api.post('/factories', payload).then(r => r.data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['factories'] }); toast.success('Factory created.'); },
    onError:   (err) => toast.error(err.response?.data?.message || 'Failed to create factory.'),
  });
};
