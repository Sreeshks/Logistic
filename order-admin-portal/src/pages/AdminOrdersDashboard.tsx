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
} from 'lucide-react';
import { ordersApi } from '../api/orders.api';
import { WaybillModal } from '../components/WaybillModal';
import type { OrderItem, OrderCreateData, OrderUpdateData, OrderStatus } from '../types/order';

export const AdminOrdersDashboard: React.FC = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');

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

  // Tracking Visibility Toggle
  const { data: toggleData, isLoading: toggleLoading } = useQuery({
    queryKey: ['portal-tracking-toggle'],
    queryFn: async () => {
      try {
        const res = await fetch('http://localhost:8000/api/v1/public/orders/tracking-toggle');
        return await res.json();
      } catch {
        return { data: { show_tracking: true } };
      }
    },
  });

  const isTrackingVisible = toggleData?.data?.show_tracking !== false;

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
          <span className="px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-full border border-amber-200">
            PENDING
          </span>
        );
      case 'PICKED_UP':
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">
            PICKED UP
          </span>
        );
      case 'IN_TRANSIT':
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-orange-100 text-orange-800 rounded-full border border-orange-200 animate-pulse">
            IN TRANSIT
          </span>
        );
      case 'OUT_FOR_DELIVERY':
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-purple-100 text-purple-800 rounded-full border border-purple-200">
            OUT FOR DELIVERY
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
            DELIVERED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2.5 py-1 text-xs font-bold bg-rose-100 text-rose-800 rounded-full border border-rose-200">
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
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 transition-all ${
            toastMsg.type === 'success'
              ? 'bg-emerald-900 text-white border-emerald-700'
              : 'bg-rose-900 text-white border-rose-700'
          }`}
        >
          {toastMsg.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          <span className="text-xs font-bold">{toastMsg.text}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Package className="w-7 h-7 text-orange-600" />
            Cargo Orders & Tracking Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create internal orders, update real-time GPS locations, and manage consignment tracking records.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            generateTrackingNumber();
            setIsCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white font-bold text-sm rounded-xl shadow-md transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Cargo Order</span>
        </button>
      </div>

      {/* Landing Page Tracking Visibility Toggle Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-700/60 shadow-md text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={`p-2.5 rounded-xl ${
              isTrackingVisible
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
            }`}
          >
            <Search className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Live Consignment Tracking Service</h3>
              <span
                className={`px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider rounded-full border ${
                  isTrackingVisible
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                }`}
              >
                {isTrackingVisible ? 'Tracking Online' : 'Service Offline'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Public consignment tracking is actively synchronized with the central database and carrier network.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-center bg-slate-800/80 px-3.5 py-1.5 rounded-xl border border-slate-700 text-xs text-slate-300 font-semibold">
          <span>Total Database Consignments:</span>
          <span className="px-2 py-0.5 rounded-lg bg-orange-600 text-white font-bold">{totalCount}</span>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Tracking #, Sender, Recipient, Destination..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as OrderStatus | '')}
            className="px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PICKED_UP">Picked Up</option>
            <option value="IN_TRANSIT">In Transit</option>
            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <button
            onClick={() => refetch()}
            className="p-2 text-slate-600 hover:text-slate-900 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-500 font-medium">Loading cargo orders...</div>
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
                      <div className="font-mono font-bold text-orange-600">{order.tracking_number}</div>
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
                    <td className="px-6 py-4 text-right space-x-2">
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Add Internal Cargo Order</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tracking Number</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={formData.tracking_number}
                    onChange={(e) => setFormData({ ...formData, tracking_number: e.target.value })}
                    className="flex-grow p-2.5 border border-slate-300 rounded-xl font-mono text-orange-600 font-bold focus:ring-2 focus:ring-orange-500 uppercase bg-white"
                  />
                  <button
                    type="button"
                    onClick={generateTrackingNumber}
                    className="px-3 py-2 bg-slate-100 text-slate-700 font-bold text-xs rounded-xl hover:bg-slate-200 cursor-pointer"
                  >
                    Generate
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={formData.sender_name}
                    onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                    placeholder="e.g. Mohammed Al-Busaidi"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Origin Hub</label>
                  <input
                    type="text"
                    required
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <select
                    value={formData.service_type}
                    onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="PICKED_UP">Picked Up</option>
                    <option value="IN_TRANSIT">In Transit</option>
                    <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                    <option value="DELIVERED">Delivered</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Location</label>
                  <input
                    type="text"
                    value={formData.current_location}
                    onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                    placeholder="e.g. Ruwi Depot"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Delivery</label>
                  <input
                    type="text"
                    value={formData.estimated_delivery}
                    onChange={(e) => setFormData({ ...formData, estimated_delivery: e.target.value })}
                    placeholder="e.g. 5-7 Business Days"
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                Update Order <span className="font-mono text-orange-600">({formData.tracking_number})</span>
              </h3>
              <button onClick={() => setEditingOrder(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sender Name</label>
                  <input
                    type="text"
                    required
                    value={formData.sender_name}
                    onChange={(e) => setFormData({ ...formData, sender_name: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Recipient Name</label>
                  <input
                    type="text"
                    required
                    value={formData.recipient_name}
                    onChange={(e) => setFormData({ ...formData, recipient_name: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Origin Hub</label>
                  <input
                    type="text"
                    required
                    value={formData.origin}
                    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Destination Address</label>
                  <input
                    type="text"
                    required
                    value={formData.destination}
                    onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Service Type</label>
                  <select
                    value={formData.service_type}
                    onChange={(e) => setFormData({ ...formData, service_type: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Current Location</label>
                  <input
                    type="text"
                    value={formData.current_location}
                    onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Estimated Delivery</label>
                  <input
                    type="text"
                    value={formData.estimated_delivery}
                    onChange={(e) => setFormData({ ...formData, estimated_delivery: e.target.value })}
                    className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all disabled:opacity-50 cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Update Checkpoint & Status</h3>
                <p className="text-xs text-orange-600 font-mono font-bold">{statusUpdatingOrder.tracking_number}</p>
              </div>
              <button onClick={() => setStatusUpdatingOrder(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={quickStatus}
                  onChange={(e) => setQuickStatus(e.target.value as OrderStatus)}
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Current Location</label>
                <input
                  type="text"
                  value={quickLocation}
                  onChange={(e) => setQuickLocation(e.target.value)}
                  placeholder="e.g. Dubai Cargo Transit Hub"
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status Update Note</label>
                <input
                  type="text"
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  placeholder="e.g. Cleared customs, loaded onto aircraft"
                  className="w-full p-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-orange-500 bg-white text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStatusUpdatingOrder(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer text-sm"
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
                className="px-5 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer text-sm"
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
              <h4 className="text-base font-bold text-slate-900">Delete Order?</h4>
              <p className="text-xs text-slate-500 mt-1">
                Are you sure you want to delete this order? This action cannot be undone.
              </p>
            </div>
            <div className="flex justify-center gap-3 pt-2">
              <button
                onClick={() => setDeletingId(null)}
                className="px-4 py-2 border border-slate-300 rounded-xl text-slate-700 hover:bg-slate-50 cursor-pointer text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => deleteMutation.mutate(deletingId)}
                disabled={deleteMutation.isPending}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-md transition-all cursor-pointer text-sm"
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
