import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Package,
  Plus,
  Search,
  Truck,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  RefreshCw,
  X,
  AlertTriangle,
  Printer,
  ChevronRight,
  Boxes,
  Copy,
  Check,
  User,
  ArrowRight,
  SlidersHorizontal,
  Navigation,
  Globe,
  Loader2,
} from 'lucide-react';
import { ordersApi } from '../api/orders.api';
import { WaybillModal } from '../components/WaybillModal';
import type { OrderItem, OrderCreateData, OrderUpdateData, OrderStatus } from '../types/order';

export const AdminOrdersDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [copiedTracking, setCopiedTracking] = useState<string | null>(null);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderItem | null>(null);
  const [statusUpdatingOrder, setStatusUpdatingOrder] = useState<OrderItem | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [waybillOrder, setWaybillOrder] = useState<OrderItem | null>(null);

  // Quick Status Form
  const [quickStatus, setQuickStatus] = useState<OrderStatus>('IN_TRANSIT');
  const [quickLocation, setQuickLocation] = useState('');
  const [quickNotes, setQuickNotes] = useState('');

  // Toast
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ type, text });
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Copy tracking number helper
  const handleCopyTracking = (trackingNum: string) => {
    navigator.clipboard.writeText(trackingNum);
    setCopiedTracking(trackingNum);
    showToast(`Tracking # ${trackingNum} copied to clipboard!`);
    setTimeout(() => setCopiedTracking(null), 2000);
  };

  // Landing Page Tracking Visibility Toggle Query & Mutation
  const { data: toggleData, isLoading: toggleLoading } = useQuery({
    queryKey: ['portal-tracking-toggle'],
    queryFn: () => ordersApi.getTrackingToggle(),
  });

  const isTrackingVisible = toggleData?.data?.show_tracking !== false;

  const toggleMutation = useMutation({
    mutationFn: (newState: boolean) => ordersApi.updateTrackingToggle(newState),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['portal-tracking-toggle'] });
      queryClient.invalidateQueries({ queryKey: ['tracking-toggle'] });
      queryClient.invalidateQueries({ queryKey: ['home-hero'] });
      if (res?.data?.show_tracking) {
        showToast('Live Tracking bar is now VISIBLE on the website landing page.');
      } else {
        showToast('Live Tracking bar is now HIDDEN from the website landing page.');
      }
    },
    onError: () => {
      showToast('Failed to update tracking toggle state.', 'error');
    },
  });

  // Form State
  const [formData, setFormData] = useState<OrderCreateData>({
    tracking_number: '',
    sender_name: '',
    recipient_name: '',
    origin: 'Ruwi Branch, Muscat, Oman',
    destination: '',
    service_type: 'Air Cargo',
    status: 'PENDING',
    current_location: '',
    estimated_delivery: '',
    notes: '',
  });

  const generateTrackingNumber = () => {
    const random = Math.floor(100000 + Math.random() * 900000);
    setFormData((prev) => ({ ...prev, tracking_number: `WSC-${random}` }));
  };

  const resetForm = () => {
    setFormData({
      tracking_number: '',
      sender_name: '',
      recipient_name: '',
      origin: 'Ruwi Branch, Muscat, Oman',
      destination: '',
      service_type: 'Air Cargo',
      status: 'PENDING',
      current_location: '',
      estimated_delivery: '',
      notes: '',
    });
  };

  // Queries
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['portal-orders', page, search, statusFilter],
    queryFn: () =>
      ordersApi.getOrders({
        page,
        limit: 50,
        search: search || undefined,
        status: statusFilter || undefined,
      }),
  });

  const orders: OrderItem[] = data?.data || [];
  const totalCount = data?.meta?.total ?? orders.length;
  const inTransitCount = orders.filter((o) => o.status === 'IN_TRANSIT' || o.status === 'OUT_FOR_DELIVERY').length;
  const deliveredCount = orders.filter((o) => o.status === 'DELIVERED').length;

  // Mutations
  const createMutation = useMutation({
    mutationFn: (newOrder: OrderCreateData) => ordersApi.createOrder(newOrder),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] });
      setIsCreateOpen(false);
      resetForm();
      showToast(`Order ${res?.data?.tracking_number || ''} created successfully!`);
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || err?.response?.data?.detail || 'Failed to create order', 'error');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: OrderUpdateData }) => ordersApi.updateOrder(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] });
      setEditingOrder(null);
      resetForm();
      showToast('Consignment details updated successfully!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Failed to update order', 'error');
    },
  });

  const quickStatusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      current_location,
      notes,
    }: {
      id: number;
      status: OrderStatus;
      current_location?: string;
      notes?: string;
    }) => ordersApi.updateOrderStatus(id, status, current_location, notes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] });
      setStatusUpdatingOrder(null);
      showToast('Checkpoint & status updated successfully!');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Failed to update status', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => ordersApi.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-orders'] });
      setDeletingId(null);
      showToast('Consignment deleted successfully.');
    },
    onError: (err: any) => {
      showToast(err?.response?.data?.message || 'Failed to delete order', 'error');
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.tracking_number || !formData.sender_name || !formData.destination) {
      showToast('Tracking Number, Sender, and Destination are required', 'error');
      return;
    }
    createMutation.mutate(formData);
  };

  const handleUpdateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;
    updateMutation.mutate({ id: editingOrder.id, data: formData });
  };

  const startEdit = (order: OrderItem) => {
    setEditingOrder(order);
    setFormData({
      tracking_number: order.tracking_number,
      sender_name: order.sender_name,
      recipient_name: order.recipient_name,
      origin: order.origin,
      destination: order.destination,
      service_type: order.service_type,
      status: order.status,
      current_location: order.current_location || '',
      estimated_delivery: order.estimated_delivery || '',
      notes: order.notes || '',
    });
  };

  const startQuickStatus = (order: OrderItem) => {
    setStatusUpdatingOrder(order);
    setQuickStatus(order.status);
    setQuickLocation(order.current_location || '');
    setQuickNotes(order.notes || '');
  };

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-full border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            PENDING
          </span>
        );
      case 'PICKED_UP':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            PICKED UP
          </span>
        );
      case 'IN_TRANSIT':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-orange-100 text-orange-800 rounded-full border border-orange-200 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-500" />
            IN TRANSIT
          </span>
        );
      case 'OUT_FOR_DELIVERY':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-purple-100 text-purple-800 rounded-full border border-purple-200">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            OUT FOR DELIVERY
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            DELIVERED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-rose-100 text-rose-800 rounded-full border border-rose-200">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            CANCELLED
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-slate-100 text-slate-800 rounded-full">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed bottom-4 sm:bottom-6 right-4 sm:right-6 left-4 sm:left-auto z-50 px-4 sm:px-5 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 transition-all ${
            toastMsg.type === 'success'
              ? 'bg-emerald-950 text-white border-emerald-700 shadow-emerald-900/30'
              : 'bg-rose-950 text-white border-rose-700 shadow-rose-900/30'
          }`}
        >
          {toastMsg.type === 'success' ? (
            <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold flex-1">{toastMsg.text}</span>
          <button onClick={() => setToastMsg(null)} className="text-slate-400 hover:text-white p-1">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-orange-600 rounded-xl text-white shadow-md shadow-orange-600/20">
              <Package className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight uppercase">
                Cargo Orders & Tracking Management
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                Create internal orders, update real-time GPS locations, and manage consignment tracking records.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            resetForm();
            generateTrackingNumber();
            setIsCreateOpen(true);
          }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-orange-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Cargo Order</span>
        </button>
      </div>

      {/* Quick Summary Cards (Mobile & Desktop) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Total Consignments</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg sm:text-2xl font-black text-slate-900">{totalCount}</span>
            <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">Orders</span>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-xs font-bold text-orange-600 uppercase tracking-wider">In-Transit</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg sm:text-2xl font-black text-orange-600">{inTransitCount}</span>
            <span className="text-[10px] text-orange-500 font-semibold hidden sm:inline">Active</span>
          </div>
        </div>
        <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <span className="text-[10px] sm:text-xs font-bold text-emerald-600 uppercase tracking-wider">Delivered</span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-lg sm:text-2xl font-black text-emerald-600">{deliveredCount}</span>
            <span className="text-[10px] text-emerald-500 font-semibold hidden sm:inline">Completed</span>
          </div>
        </div>
      </div>

      {/* Landing Page Tracking Visibility Toggle Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-700/60 shadow-md text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 w-full sm:w-auto">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${
              isTrackingVisible
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}
          >
            <Search className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-white">Landing Page Tracking Search Bar</h3>
              <span
                className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full border ${
                  isTrackingVisible
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {isTrackingVisible ? 'Visible on Website' : 'Hidden on Website'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1 sm:mt-0.5 leading-relaxed">
              {isTrackingVisible
                ? 'Public shipment tracking search bar is currently DISPLAYED on the home landing page.'
                : 'Public shipment tracking search bar is currently HIDDEN from the home landing page.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-3 pt-2 sm:pt-0 border-t border-slate-800 sm:border-t-0">
          <span className="text-xs font-semibold text-slate-300">
            {isTrackingVisible ? 'Active (ON)' : 'Disabled (OFF)'}
          </span>
          <button
            type="button"
            disabled={toggleMutation.isPending || toggleLoading}
            onClick={() => toggleMutation.mutate(!isTrackingVisible)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 disabled:opacity-50 ${
              isTrackingVisible ? 'bg-emerald-500' : 'bg-slate-600'
            }`}
            title={isTrackingVisible ? 'Click to hide tracking bar on website' : 'Click to show tracking bar on website'}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                isTrackingVisible ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search Tracking #, Sender, Recipient, Destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
            className="flex-1 md:flex-none px-3 py-2.5 text-xs sm:text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white font-medium text-slate-700"
          >
            <option value="">All Statuses ({totalCount})</option>
            <option value="PENDING">Pending</option>
            <option value="PICKED_UP">Picked Up</option>
            <option value="IN_TRANSIT">In Transit</option>
            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <button
            onClick={() => refetch()}
            className="p-2.5 text-slate-600 hover:text-slate-900 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
            title="Refresh orders list"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin text-orange-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* MOBILE CARD VIEW (< md screens) */}
      <div className="block md:hidden space-y-3.5">
        {isLoading ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 font-medium">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-600 mb-2" />
            Loading cargo orders...
          </div>
        ) : isError ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-rose-600 font-medium">
            Failed to load orders. Please refresh.
          </div>
        ) : orders.length === 0 ? (
          <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />
            <p className="font-bold text-slate-800">No Orders Found</p>
            <p className="text-xs text-slate-400 mt-1">Tap "+ Add New Cargo Order" above to create one.</p>
          </div>
        ) : (
          orders.map((order: OrderItem) => (
            <div
              key={order.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-xs p-4 space-y-3 transition-all hover:border-orange-300"
            >
              {/* Header: Tracking # & Status Badge */}
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-sm font-black text-orange-600 tracking-wide">
                      {order.tracking_number}
                    </span>
                    <button
                      onClick={() => handleCopyTracking(order.tracking_number)}
                      className="p-1 text-slate-400 hover:text-orange-600 rounded-md transition-colors"
                      title="Copy Tracking #"
                    >
                      {copiedTracking === order.tracking_number ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <span className="inline-block text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                    {order.service_type || 'Cargo'}
                  </span>
                </div>

                <button
                  onClick={() => startQuickStatus(order)}
                  className="cursor-pointer group flex items-center gap-1"
                  title="Update status"
                >
                  {getStatusBadge(order.status)}
                  <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-slate-700" />
                </button>
              </div>

              {/* Route & Destination */}
              <div className="bg-slate-50/80 p-2.5 rounded-xl border border-slate-100 space-y-1.5 text-xs">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                  <span className="text-slate-500 font-medium">From:</span>
                  <span className="font-semibold text-slate-800 line-clamp-1">{order.origin}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-800">
                  <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                  <span className="text-slate-500 font-medium">To:</span>
                  <span className="font-bold text-slate-900 line-clamp-1">{order.destination}</span>
                </div>
              </div>

              {/* Sender & Recipient */}
              <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Sender</span>
                  <p className="font-semibold text-slate-800 line-clamp-1">{order.sender_name}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Recipient</span>
                  <p className="font-semibold text-slate-800 line-clamp-1">{order.recipient_name}</p>
                </div>
              </div>

              {/* Location & Delivery */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1 text-slate-700 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                  <span className="line-clamp-1">{order.current_location || 'Hub Processing'}</span>
                </div>
                {order.estimated_delivery && (
                  <div className="flex items-center gap-1 text-slate-400 text-[11px]">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Est: {order.estimated_delivery}</span>
                  </div>
                )}
              </div>

              {/* Touch Friendly Action Buttons */}
              <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-slate-100">
                <button
                  onClick={() => setWaybillOrder(order)}
                  className="py-2.5 px-2 bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span className="text-[10px]">Waybill</span>
                </button>
                <button
                  onClick={() => startQuickStatus(order)}
                  className="py-2.5 px-2 bg-orange-50 hover:bg-orange-100 active:bg-orange-200 text-orange-700 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Truck className="w-4 h-4 text-orange-600" />
                  <span className="text-[10px]">Status</span>
                </button>
                <button
                  onClick={() => startEdit(order)}
                  className="py-2.5 px-2 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 text-blue-700 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Edit2 className="w-4 h-4 text-blue-600" />
                  <span className="text-[10px]">Edit</span>
                </button>
                <button
                  onClick={() => setDeletingId(order.id)}
                  className="py-2.5 px-2 bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 rounded-xl text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4 text-rose-600" />
                  <span className="text-[10px]">Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* DESKTOP ORDERS TABLE (>= md screens) */}
      <div className="hidden md:block bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-medium">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-orange-600 mb-2" />
            Loading cargo orders...
          </div>
        ) : isError ? (
          <div className="p-12 text-center text-rose-500 font-medium">Failed to load orders. Please refresh.</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="font-semibold text-slate-700">No Orders Found</p>
            <p className="text-xs text-slate-400 mt-1">Click "Add New Cargo Order" to create a shipment tracking record.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-4">Tracking #</th>
                  <th className="px-6 py-4">Sender / Recipient</th>
                  <th className="px-6 py-4">Service & Route</th>
                  <th className="px-6 py-4">Current Location</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order: OrderItem) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-orange-600">{order.tracking_number}</span>
                        <button
                          onClick={() => handleCopyTracking(order.tracking_number)}
                          className="p-1 text-slate-400 hover:text-orange-600 rounded transition-colors"
                          title="Copy Tracking #"
                        >
                          {copiedTracking === order.tracking_number ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div className="text-[11px] text-slate-400">Est. Delivery: {order.estimated_delivery || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900">{order.sender_name}</div>
                      <div className="text-xs text-slate-500">To: {order.recipient_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-block text-xs font-semibold text-slate-800 bg-slate-100 px-2 py-0.5 rounded mb-1">
                        {order.service_type}
                      </span>
                      <div className="text-xs text-slate-500 line-clamp-1">
                        {order.origin} → <span className="font-semibold text-slate-800">{order.destination}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                        <span>{order.current_location || 'Hub Processing'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => startQuickStatus(order)}
                        className="cursor-pointer group flex items-center gap-1"
                        title="Click to update status and location"
                      >
                        {getStatusBadge(order.status)}
                        <ChevronRight className="w-3 h-3 text-slate-400 group-hover:text-slate-700" />
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right space-x-1 sm:space-x-2">
                      <button
                        onClick={() => setWaybillOrder(order)}
                        className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        title="Print Waybill Receipt"
                      >
                        <Printer className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => startQuickStatus(order)}
                        className="p-1.5 text-slate-600 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors cursor-pointer"
                        title="Quick Status & Checkpoint Update"
                      >
                        <Truck className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => startEdit(order)}
                        className="p-1.5 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Edit / Update Details"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDeletingId(order.id)}
                        className="p-1.5 text-slate-600 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        title="Delete Order"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE ORDER MODAL */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-orange-600 text-white rounded-lg">
                  <Package className="w-4 h-4" />
                </div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">Add Internal Cargo Order</h3>
              </div>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tracking Number</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={formData.tracking_number}
                    onChange={(e) => setFormData({ ...formData, tracking_number: e.target.value })}
                    className="flex-grow p-2.5 sm:p-3 border border-slate-300 rounded-xl font-mono text-orange-600 font-bold focus:ring-2 focus:ring-orange-500 uppercase bg-white text-sm sm:text-base"
                  />
                  <button
                    type="button"
                    onClick={generateTrackingNumber}
                    className="px-3.5 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer shrink-0"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={formData.sender_name}
                    onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                    placeholder="e.g. Mohammed Al-Busaidi"
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={formData.recipient_name}
                    onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })}
                    placeholder="e.g. Rahul Sharma"
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Origin Hub</label>
                  <input
                    type="text"
                    required
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destination Address</label>
                  <input
                    type="text"
                    required
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    placeholder="e.g. Kochi, Kerala, India"
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <select
                    value={formData.service_type}
                    onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  >
                    <option value="Air Cargo">Air Cargo</option>
                    <option value="Sea Cargo">Sea Cargo</option>
                    <option value="Door to Door Service">Door to Door Service</option>
                    <option value="Road Cargo">Road Cargo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as OrderStatus })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PICKED_UP">Picked Up</option>
                    <option value="IN_TRANSIT">In Transit</option>
                    <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                    <option value="DELIVERED">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Location</label>
                  <input
                    type="text"
                    value={formData.current_location}
                    onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                    placeholder="e.g. Ruwi Depot"
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Delivery</label>
                  <input
                    type="text"
                    value={formData.estimated_delivery}
                    onChange={(e) => setFormData({ ...formData, estimated_delivery: e.target.value })}
                    placeholder="e.g. 5-7 Business Days"
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Optional internal remarks..."
                  className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white resize-none text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1 sm:flex-none px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold rounded-xl shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50 cursor-pointer text-sm"
                >
                  {createMutation.isPending ? 'Creating...' : 'Save Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ORDER MODAL */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Update Order <span className="font-mono text-orange-600 font-bold">({formData.tracking_number})</span>
              </h3>
              <button
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={formData.sender_name}
                    onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={formData.recipient_name}
                    onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Origin Hub</label>
                  <input
                    type="text"
                    required
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destination Address</label>
                  <input
                    type="text"
                    required
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <select
                    value={formData.service_type}
                    onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  >
                    <option value="Air Cargo">Air Cargo</option>
                    <option value="Sea Cargo">Sea Cargo</option>
                    <option value="Door to Door Service">Door to Door Service</option>
                    <option value="Road Cargo">Road Cargo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as OrderStatus })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PICKED_UP">Picked Up</option>
                    <option value="IN_TRANSIT">In Transit</option>
                    <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Location</label>
                  <input
                    type="text"
                    value={formData.current_location}
                    onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Delivery</label>
                  <input
                    type="text"
                    value={formData.estimated_delivery}
                    onChange={(e) => setFormData({ ...formData, estimated_delivery: e.target.value })}
                    className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white resize-none text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="flex-1 sm:flex-none px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold rounded-xl shadow-lg shadow-orange-600/20 transition-all disabled:opacity-50 cursor-pointer text-sm"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Update Details'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK STATUS & LOCATION MODAL */}
      {statusUpdatingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Update Checkpoint & Status</h3>
                <p className="text-xs text-orange-600 font-mono font-bold">{statusUpdatingOrder.tracking_number}</p>
              </div>
              <button
                onClick={() => setStatusUpdatingOrder(null)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={quickStatus}
                  onChange={(e) => setQuickStatus(e.target.value as OrderStatus)}
                  className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                >
                  <option value="PENDING">Pending</option>
                  <option value="PICKED_UP">Picked Up</option>
                  <option value="IN_TRANSIT">In Transit</option>
                  <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                  <option value="DELIVERED">Delivered</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Current Location / Hub</label>
                <input
                  type="text"
                  value={quickLocation}
                  onChange={(e) => setQuickLocation(e.target.value)}
                  placeholder="e.g. Dubai Cargo Transit Hub"
                  className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Update Note</label>
                <input
                  type="text"
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  placeholder="e.g. Cleared customs, loaded onto aircraft"
                  className="w-full p-2.5 sm:p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStatusUpdatingOrder(null)}
                className="flex-1 sm:flex-none px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer font-semibold text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={quickStatusMutation.isPending}
                onClick={() =>
                  quickStatusMutation.mutate({
                    id: statusUpdatingOrder.id,
                    status: quickStatus,
                    current_location: quickLocation,
                    notes: quickNotes,
                  })
                }
                className="flex-1 sm:flex-none px-6 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-98 text-white font-extrabold rounded-xl shadow-lg shadow-orange-600/20 transition-all cursor-pointer text-sm"
              >
                {quickStatusMutation.isPending ? 'Updating...' : 'Save Checkpoint'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRM MODAL */}
      {deletingId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-bold text-slate-900">Delete Consignment?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete this order? This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="flex-1 px-4 py-2.5 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deletingId)}
                disabled={deleteMutation.isPending}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-extrabold rounded-xl shadow-md transition-all cursor-pointer text-sm"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT WAYBILL MODAL */}
      {waybillOrder && <WaybillModal order={waybillOrder} onClose={() => setWaybillOrder(null)} />}
    </div>
  );
};
