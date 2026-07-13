/**
 * Hand-maintained React Query hooks for the Dalbo iyo Faa'iido API.
 * Api version: 0.1.0
 */
import {
  useMutation,
  useQuery
} from '@tanstack/react-query';
import type {
  MutationFunction,
  QueryFunction,
  QueryKey,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult
} from '@tanstack/react-query';

import type {
  AdminOrder,
  AdminOrderDetail,
  AdminOrderUpdate,
  AdminUser,
  AuthUserEnvelope,
  DashboardSummary,
  ErrorEnvelope,
  HealthStatus,
  ListAllOrdersParams,
  MarkPartialPaymentBody,
  Order,
  OrderDetail,
  OrderImage,
  OrderImageInput,
  OrderInput,
  OrderMessage,
  OrderMessageInput,
  Payment,
  PaymentInput,
  PaymentSettings,
  PublicPaymentSettings,
  Quotation,
  QuotationInput,
  UpdatePaymentSettingsBody,
  UpdateUserRoleBody,
  UploadUrlRequest,
  UploadUrlResponse,
} from './api.schemas';

import { customFetch } from '../custom-fetch';
import type { ErrorType, BodyType } from '../custom-fetch';

type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];

// ─── Helpers ─────────────────────────────────────────────────────────────────

type QOptions<T, TData = T, TError = ErrorType<unknown>> = {
  query?: Omit<UseQueryOptions<T, TError, TData>, 'queryKey' | 'queryFn'> & { queryKey?: QueryKey };
  request?: SecondParameter<typeof customFetch>;
};

// Internal helper — uses any to avoid TypeScript's unique symbol / unresolvable declaration errors.
// All public-facing hooks have explicit, correct return types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mkQuery(queryKey: QueryKey, queryFn: QueryFunction<any>, opts?: any): any {
  const key = opts?.query?.queryKey ?? queryKey;
  const { queryKey: _k, ...restQuery } = opts?.query ?? {};
  const q = useQuery({ queryKey: key, queryFn, ...restQuery });
  return Object.assign(q, { queryKey: key });
}

// ─── Health ──────────────────────────────────────────────────────────────────

export const getHealthCheckQueryKey = () => ['/api/healthz'] as const;

export const useHealthCheck = (
  opts?: QOptions<HealthStatus>
): UseQueryResult<HealthStatus> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getHealthCheckQueryKey(),
    ({ signal }) => customFetch<HealthStatus>('/api/healthz', { method: 'GET', signal, ...opts?.request }),
    opts
  );

// ─── Auth ────────────────────────────────────────────────────────────────────

export const getGetCurrentAuthUserQueryKey = () => ['/api/auth/user'] as const;

export const useGetCurrentAuthUser = (
  opts?: QOptions<AuthUserEnvelope>
): UseQueryResult<AuthUserEnvelope> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getGetCurrentAuthUserQueryKey(),
    ({ signal }) => customFetch<AuthUserEnvelope>('/api/auth/user', { method: 'GET', signal, ...opts?.request }),
    opts
  );

// ─── Storage ─────────────────────────────────────────────────────────────────

export const useRequestUploadUrl = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<UploadUrlResponse, TError, { data: BodyType<UploadUrlRequest> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<UploadUrlResponse, TError, { data: BodyType<UploadUrlRequest> }, TContext> => {
  const mutationFn: MutationFunction<UploadUrlResponse, { data: BodyType<UploadUrlRequest> }> = ({ data }) =>
    customFetch<UploadUrlResponse>('/api/storage/uploads/request-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      ...opts?.request,
    });
  return useMutation({ mutationFn, ...opts?.mutation });
};

// ─── Customer Orders ──────────────────────────────────────────────────────────

export const getListMyOrdersQueryKey = () => ['/api/orders'] as const;

export const useListMyOrders = (
  opts?: QOptions<Order[]>
): UseQueryResult<Order[]> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getListMyOrdersQueryKey(),
    ({ signal }) => customFetch<Order[]>('/api/orders', { method: 'GET', signal, ...opts?.request }),
    opts
  );

export const useCreateOrder = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Order, TError, { data: BodyType<OrderInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Order, TError, { data: BodyType<OrderInput> }, TContext> =>
  useMutation({
    mutationFn: ({ data }) =>
      customFetch<Order>('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const getGetOrderQueryKey = (id: number) => [`/api/orders/${id}`] as const;

export const useGetOrder = (
  id: number,
  opts?: QOptions<OrderDetail>
): UseQueryResult<OrderDetail> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getGetOrderQueryKey(id),
    ({ signal }) => customFetch<OrderDetail>(`/api/orders/${id}`, { method: 'GET', signal, ...opts?.request }),
    { query: { enabled: !!id, ...opts?.query }, request: opts?.request }
  );

export const useAddOrderImage = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<OrderImage, TError, { id: number; data: BodyType<OrderImageInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<OrderImage, TError, { id: number; data: BodyType<OrderImageInput> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<OrderImage>(`/api/orders/${id}/images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const useDeleteOrderImage = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<void, TError, { id: number; imageId: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<void, TError, { id: number; imageId: number }, TContext> =>
  useMutation({
    mutationFn: ({ id, imageId }) =>
      customFetch<void>(`/api/orders/${id}/images/${imageId}`, { method: 'DELETE', ...opts?.request }),
    ...opts?.mutation,
  });

export const useAcceptQuotation = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Quotation, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Quotation, TError, { id: number }, TContext> =>
  useMutation({
    mutationFn: ({ id }) =>
      customFetch<Quotation>(`/api/orders/${id}/quotation/accept`, { method: 'PATCH', ...opts?.request }),
    ...opts?.mutation,
  });

export const useRejectQuotation = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Quotation, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Quotation, TError, { id: number }, TContext> =>
  useMutation({
    mutationFn: ({ id }) =>
      customFetch<Quotation>(`/api/orders/${id}/quotation/reject`, { method: 'PATCH', ...opts?.request }),
    ...opts?.mutation,
  });

export const getListOrderMessagesQueryKey = (id: number) => [`/api/orders/${id}/messages`] as const;

export const useListOrderMessages = (
  id: number,
  opts?: QOptions<OrderMessage[]>
): UseQueryResult<OrderMessage[]> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getListOrderMessagesQueryKey(id),
    ({ signal }) => customFetch<OrderMessage[]>(`/api/orders/${id}/messages`, { method: 'GET', signal, ...opts?.request }),
    { query: { enabled: !!id, ...opts?.query }, request: opts?.request }
  );

export const useSendOrderMessage = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<OrderMessage, TError, { id: number; data: BodyType<OrderMessageInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<OrderMessage, TError, { id: number; data: BodyType<OrderMessageInput> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<OrderMessage>(`/api/orders/${id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const useSubmitPayment = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Payment, TError, { id: number; data: BodyType<PaymentInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Payment, TError, { id: number; data: BodyType<PaymentInput> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<Payment>(`/api/orders/${id}/payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

// ─── Public Payment Settings ──────────────────────────────────────────────────

export const getGetPublicPaymentSettingsQueryKey = () => ['/api/settings/payment'] as const;

export const useGetPublicPaymentSettings = (
  opts?: QOptions<PublicPaymentSettings>
): UseQueryResult<PublicPaymentSettings> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getGetPublicPaymentSettingsQueryKey(),
    ({ signal }) => customFetch<PublicPaymentSettings>('/api/settings/payment', { method: 'GET', signal, ...opts?.request }),
    { query: { staleTime: 60_000, ...opts?.query }, request: opts?.request }
  );

// ─── Admin Orders ─────────────────────────────────────────────────────────────

export const getListAllOrdersQueryKey = (params?: ListAllOrdersParams) =>
  ['/api/admin/orders', ...(params ? [params] : [])] as const;

export const useListAllOrders = (
  params?: ListAllOrdersParams,
  opts?: QOptions<AdminOrder[]>
): UseQueryResult<AdminOrder[]> & { queryKey: QueryKey } => {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set('status', params.status);
  if (params?.platform) searchParams.set('platform', params.platform);
  const qs = searchParams.toString();
  const url = `/api/admin/orders${qs ? `?${qs}` : ''}`;
  return mkQuery(
    opts?.query?.queryKey ?? getListAllOrdersQueryKey(params),
    ({ signal }) => customFetch<AdminOrder[]>(url, { method: 'GET', signal, ...opts?.request }),
    opts
  );
};

export const getAdminGetOrderQueryKey = (id: number) => [`/api/admin/orders/${id}`] as const;

export const useAdminGetOrder = (
  id: number,
  opts?: QOptions<AdminOrderDetail>
): UseQueryResult<AdminOrderDetail> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getAdminGetOrderQueryKey(id),
    ({ signal }) => customFetch<AdminOrderDetail>(`/api/admin/orders/${id}`, { method: 'GET', signal, ...opts?.request }),
    { query: { enabled: !!id, ...opts?.query }, request: opts?.request }
  );

export const useAdminUpdateOrder = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<AdminOrder, TError, { id: number; data: BodyType<AdminOrderUpdate> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<AdminOrder, TError, { id: number; data: BodyType<AdminOrderUpdate> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<AdminOrder>(`/api/admin/orders/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const useCreateQuotation = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Quotation, TError, { id: number; data: BodyType<QuotationInput> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Quotation, TError, { id: number; data: BodyType<QuotationInput> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<Quotation>(`/api/admin/orders/${id}/quotation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const useVerifyPayment = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Payment, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Payment, TError, { id: number }, TContext> =>
  useMutation({
    mutationFn: ({ id }) =>
      customFetch<Payment>(`/api/admin/orders/${id}/payment/verify`, { method: 'PATCH', ...opts?.request }),
    ...opts?.mutation,
  });

export const useMarkPartialPayment = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Payment, TError, { id: number; data: BodyType<MarkPartialPaymentBody> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Payment, TError, { id: number; data: BodyType<MarkPartialPaymentBody> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<Payment>(`/api/admin/orders/${id}/payment/partial`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export const useRejectPayment = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<Payment, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<Payment, TError, { id: number }, TContext> =>
  useMutation({
    mutationFn: ({ id }) =>
      customFetch<Payment>(`/api/admin/orders/${id}/payment/reject`, { method: 'PATCH', ...opts?.request }),
    ...opts?.mutation,
  });

// ─── Admin Users ──────────────────────────────────────────────────────────────

export const getListUsersQueryKey = () => ['/api/admin/users'] as const;

export const useListUsers = (
  opts?: QOptions<AdminUser[]>
): UseQueryResult<AdminUser[]> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getListUsersQueryKey(),
    ({ signal }) => customFetch<AdminUser[]>('/api/admin/users', { method: 'GET', signal, ...opts?.request }),
    opts
  );

export const useUpdateUserRole = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<AdminUser, TError, { id: string; data: BodyType<UpdateUserRoleBody> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<AdminUser, TError, { id: string; data: BodyType<UpdateUserRoleBody> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<AdminUser>(`/api/admin/users/${id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

// ─── Admin Dashboard ──────────────────────────────────────────────────────────

export const getGetDashboardSummaryQueryKey = () => ['/api/admin/dashboard'] as const;

export const useGetDashboardSummary = (
  opts?: QOptions<DashboardSummary>
): UseQueryResult<DashboardSummary> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getGetDashboardSummaryQueryKey(),
    ({ signal }) => customFetch<DashboardSummary>('/api/admin/dashboard', { method: 'GET', signal, ...opts?.request }),
    opts
  );

// ─── Admin Payment Settings ───────────────────────────────────────────────────

export const getGetPaymentSettingsQueryKey = () => ['/api/admin/settings/payment'] as const;

export const useGetPaymentSettings = (
  opts?: QOptions<PaymentSettings>
): UseQueryResult<PaymentSettings> & { queryKey: QueryKey } =>
  mkQuery(
    opts?.query?.queryKey ?? getGetPaymentSettingsQueryKey(),
    ({ signal }) => customFetch<PaymentSettings>('/api/admin/settings/payment', { method: 'GET', signal, ...opts?.request }),
    { query: { staleTime: 30_000, ...opts?.query }, request: opts?.request }
  );

export const useUpdatePaymentSettings = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<PaymentSettings, TError, { data: BodyType<UpdatePaymentSettingsBody> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<PaymentSettings, TError, { data: BodyType<UpdatePaymentSettingsBody> }, TContext> =>
  useMutation({
    mutationFn: ({ data }) =>
      customFetch<PaymentSettings>('/api/admin/settings/payment', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

// ─── Cancel / Reopen ─────────────────────────────────────────────────────────

export interface CancelOrderResult {
  id: number;
  status: string;
  previousStatus: string | null;
  cancellationReason: string | null;
  cancelledAt: Date | null;
  requestOnly: boolean;
}

export const useCancelOrder = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<CancelOrderResult, TError, { id: number; data: BodyType<{ reason: string; note?: string }> }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<CancelOrderResult, TError, { id: number; data: BodyType<{ reason: string; note?: string }> }, TContext> =>
  useMutation({
    mutationFn: ({ id, data }) =>
      customFetch<CancelOrderResult>(`/api/orders/${id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
        ...opts?.request,
      }),
    ...opts?.mutation,
  });

export interface ReopenOrderResult {
  id: number;
  status: string;
  updatedAt: Date;
}

export const useReopenOrder = <TError = ErrorType<ErrorEnvelope>, TContext = unknown>(
  opts?: { mutation?: UseMutationOptions<ReopenOrderResult, TError, { id: number }, TContext>; request?: SecondParameter<typeof customFetch> }
): UseMutationResult<ReopenOrderResult, TError, { id: number }, TContext> =>
  useMutation({
    mutationFn: ({ id }) =>
      customFetch<ReopenOrderResult>(`/api/admin/orders/${id}/reopen`, { method: 'PATCH', ...opts?.request }),
    ...opts?.mutation,
  });

// Re-export types consumed by app pages
export type { OrderMessage, AdminOrderDetail };
