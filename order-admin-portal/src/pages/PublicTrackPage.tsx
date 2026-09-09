import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Truck,
  MapPin,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Shield,
  RefreshCw,
  Boxes,
  ArrowRight,
  ShieldCheck,
  Package,
} from 'lucide-react';
import { ordersApi } from '../api/orders.api';
import type { PublicOrderTrackingData } from '../types/order';

const STATUS_STEPS = [
  { key: 'PENDING', label: 'Order Registered', desc: 'Waybill created and booking confirmed' },
  { key: 'PICKED_UP', label: 'Cargo Received', desc: 'Received at origin terminal depot' },
  { key: 'IN_TRANSIT', label: 'In Transit', desc: 'Active flight/vessel transit to destination' },
  { key: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', desc: 'With local courier delivery team' },
  { key: 'DELIVERED', label: 'Delivered', desc: 'Signed and completed successfully' },
];

export const PublicTrackPage: React.FC = () => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<PublicOrderTrackingData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = trackingNumber.trim();
    if (!query) return;

    setIsLoading(true);
    setSearched(true);
    setErrorMessage(null);

    try {
      const response = await ordersApi.trackOrder(query);
      if (response && response.success && response.data?.found) {
        setResult(response.data);
      } else {
        setResult(null);
        setErrorMessage(response?.message || `No cargo consignment found matching tracking number "${query}".`);
      }
    } catch (err: any) {
      setResult(null);
      setErrorMessage(
        err?.response?.data?.message ||
        `No shipment found matching tracking number "${query}". Please verify the waybill number.`
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getStepIndex = (status?: string) => {
    switch (status?.toUpperCase()) {
      case 'PENDING':
        return 0;
      case 'PICKED_UP':
        return 1;
      case 'IN_TRANSIT':
        return 2;
      case 'OUT_FOR_DELIVERY':
        return 3;
      case 'DELIVERED':
        return 4;
      case 'CANCELLED':
        return -1;
      default:
        return 0;
    }
  };

  const currentStep = result?.status ? getStepIndex(result.status) : 0;
  const isCancelled = result?.status?.toUpperCase() === 'CANCELLED';

  return (
    <div className="min-h-screen py-8 sm:py-14 px-4 sm:px-6 lg:px-8 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black text-slate-100">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Hero Title & Description */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-xs font-bold uppercase tracking-wider">
            <Truck className="w-3.5 h-3.5" />
            <span>White Star Cargo — Operations & Live Tracking</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white uppercase">
            Live Consignment Tracker
          </h1>
          <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
            Real-time telemetry and milestone scans for cross-border Oman to India cargo consignments.
          </p>
        </div>

        {/* Tracking Search Input */}
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-3 sm:p-4 shadow-2xl shadow-orange-950/20">
          <form onSubmit={handleTrack} className="flex flex-col sm:flex-row items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Enter Waybill or Tracking Number (e.g. WSC-100821)..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl pl-12 pr-4 py-3.5 text-sm sm:text-base font-semibold text-white placeholder:text-slate-500 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 text-white font-extrabold text-sm shadow-lg shadow-orange-600/30 transition-all disabled:opacity-50 shrink-0 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <span>Track Cargo</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Sample quick buttons */}
          <div className="flex items-center justify-center gap-2 mt-3 text-xs text-slate-500">
            <span>Quick Test:</span>
            <button
              type="button"
              onClick={() => {
                setTrackingNumber('WSC-100821');
              }}
              className="text-orange-400 font-bold hover:underline"
            >
              WSC-100821
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => {
                setTrackingNumber('WSC-998231');
              }}
              className="text-orange-400 font-bold hover:underline"
            >
              WSC-998231
            </button>
          </div>
        </div>

        {/* Error / Not Found */}
        {searched && !isLoading && !result && errorMessage && (
          <div className="bg-slate-900 border border-rose-800/60 rounded-3xl p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-rose-950/60 border border-rose-700/50 text-rose-400 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Consignment Not Found</h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">{errorMessage}</p>
          </div>
        )}

        {/* Result Tracking Card */}
        {result && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl space-y-6">
            {/* Top header banner */}
            <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 p-6 sm:p-8 border-b border-slate-800">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-black uppercase tracking-widest text-orange-500">
                      Tracking Consignment
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-800 text-slate-300 border border-slate-700">
                      {result.service_type || 'Air Cargo Express'}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-1">
                    {result.tracking_number}
                  </h2>
                </div>

                <div
                  className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold uppercase tracking-wider self-start sm:self-auto border shadow-md ${
                    result.status === 'DELIVERED'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : result.status === 'IN_TRANSIT'
                      ? 'bg-orange-500/20 text-orange-400 border-orange-500/40 animate-pulse'
                      : result.status === 'CANCELLED'
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500/40'
                      : 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  }`}
                >
                  {result.status?.replace(/_/g, ' ')}
                </div>
              </div>

              {/* Origin -> Destination Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-800 text-xs">
                <div className="flex items-start gap-3 bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80">
                  <div className="p-2 rounded-xl bg-orange-500/20 text-orange-400 shrink-0">
                    <Boxes className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Origin Depot</span>
                    <p className="font-bold text-white text-sm mt-0.5">{result.origin || 'Ruwi, Muscat, Oman'}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 bg-slate-950/80 p-4 rounded-2xl border border-slate-800/80">
                  <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Destination Terminal</span>
                    <p className="font-bold text-white text-sm mt-0.5">{result.destination}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stepper Timeline */}
            <div className="px-6 sm:px-8 py-4">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-6 flex items-center gap-2">
                <Clock className="w-4 h-4 text-orange-500" />
                <span>Consignment Progress Milestones</span>
              </h3>

              {isCancelled ? (
                <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-800 text-rose-300 text-sm font-bold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  <span>This consignment has been cancelled.</span>
                </div>
              ) : (
                <div className="relative">
                  {/* Stepper connecting line */}
                  <div className="hidden md:block absolute top-5 left-[10%] right-[10%] h-1 bg-slate-800 -z-0">
                    <div
                      className="h-full bg-gradient-to-r from-orange-600 to-amber-500 transition-all duration-500"
                      style={{ width: `${Math.min(100, Math.max(0, (currentStep / 4) * 100))}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative z-10">
                    {STATUS_STEPS.map((step, idx) => {
                      const isPast = idx < currentStep;
                      const isCurrent = idx === currentStep;

                      return (
                        <div key={step.key} className="flex md:flex-col items-center gap-3 md:gap-2 text-left md:text-center p-2.5 md:p-0 rounded-2xl bg-slate-950/60 md:bg-transparent border border-slate-800 md:border-none">
                          <div
                            className={`w-9 h-9 rounded-2xl flex items-center justify-center font-bold text-xs shrink-0 transition-all ${
                              isPast
                                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/30'
                                : isCurrent
                                ? 'bg-gradient-to-tr from-orange-600 to-amber-500 text-white ring-4 ring-orange-500/20 scale-110 shadow-lg shadow-orange-600/40'
                                : 'bg-slate-800 text-slate-500 border border-slate-700'
                            }`}
                          >
                            {isPast ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                          <div>
                            <div
                              className={`text-xs font-bold ${
                                isCurrent ? 'text-orange-400' : isPast ? 'text-white' : 'text-slate-500'
                              }`}
                            >
                              {step.label}
                            </div>
                            <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">
                              {step.desc}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Checkpoint Details Footer */}
            <div className="bg-slate-950 p-6 sm:p-8 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-orange-400">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500">Live GPS Location</span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {result.current_location || 'Pending Checkpoint Scan'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-emerald-400">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500">Estimated Delivery</span>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {result.estimated_delivery || 'Transit in regular schedule'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500">Last Telemetry Scan</span>
                  <p className="text-xs font-semibold text-slate-300 mt-0.5">
                    {result.last_updated ? new Date(result.last_updated).toLocaleString() : 'Recently updated'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Banner for Admin Login */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xl">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">White Star Operations & Admin Staff</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Sign in to the Admin Orders Portal to add new consignments, update checkpoints, and manage dispatch manifests.
              </p>
            </div>
          </div>

          <Link
            to="/login"
            className="px-6 py-3 rounded-2xl bg-orange-600 hover:bg-orange-500 text-white font-extrabold text-xs tracking-wider uppercase shadow-lg shadow-orange-600/30 transition-all shrink-0 flex items-center gap-2"
          >
            <span>Operations Login</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
