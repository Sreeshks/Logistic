import React from 'react';
import { X, Printer, Truck, MapPin, Calendar, CheckCircle, Package } from 'lucide-react';
import type { OrderItem } from '../types/order';

interface WaybillModalProps {
  order: OrderItem;
  onClose: () => void;
}

export const WaybillModal: React.FC<WaybillModalProps> = ({ order, onClose }) => {
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-white text-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-slate-200 max-h-[92vh] flex flex-col">
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-900 text-white no-print shrink-0">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-orange-500" />
            <span className="font-bold text-xs sm:text-sm uppercase tracking-wider">Waybill / Consignment Note</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Waybill Printable Document */}
        <div className="p-4 sm:p-8 space-y-5 sm:space-y-6 overflow-y-auto">
          {/* Company Branding & Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start border-b-2 border-slate-900 pb-4 sm:pb-6 gap-3">
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-tight">
                WHITE STAR CARGO LLC
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                International Freight Forwarding & Door-to-Door Logistics
              </p>
              <p className="text-xs text-slate-500">
                Ruwi High Street, P.O. Box 112, Muscat, Sultanate of Oman
              </p>
              <p className="text-xs text-slate-500">
                Phone: +968 9988 7766 | Email: cargo@whitestarcargo.com
              </p>
            </div>

            <div className="sm:text-right">
              <span className="inline-block px-3 py-1 bg-orange-100 text-orange-800 border border-orange-200 rounded-xl text-xs font-black uppercase tracking-wider mb-1">
                {order.service_type || 'AIR CARGO'}
              </span>
              <div className="text-base sm:text-lg font-black text-slate-900 font-mono">{order.tracking_number}</div>
              <div className="text-[11px] text-slate-500">
                Issue Date: {order.created_at ? new Date(order.created_at).toLocaleDateString() : 'N/A'}
              </div>
            </div>
          </div>

          {/* Sender & Recipient Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-orange-600">Shipper / Consignor</span>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 mt-1">{order.sender_name}</h4>
              <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{order.origin}</span>
              </p>
            </div>

            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Consignee / Recipient</span>
              <h4 className="text-sm sm:text-base font-bold text-slate-900 mt-1">{order.recipient_name}</h4>
              <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{order.destination}</span>
              </p>
            </div>
          </div>

          {/* Consignment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 border border-slate-200 rounded-2xl p-4 text-xs">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Current Status</span>
              <div className="font-extrabold text-slate-900 text-sm mt-0.5">{order.status}</div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Current Checkpoint</span>
              <div className="font-bold text-slate-900 text-sm mt-0.5">
                {order.current_location || 'Departed Facility'}
              </div>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Est. Delivery Schedule</span>
              <div className="font-bold text-slate-900 text-sm mt-0.5">
                {order.estimated_delivery || '5-7 Business Days'}
              </div>
            </div>
          </div>

          {order.notes && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-2xl p-3.5 sm:p-4 text-xs text-amber-900">
              <span className="font-bold uppercase tracking-wider text-[10px] block mb-1">Handling Instructions & Notes:</span>
              <p>{order.notes}</p>
            </div>
          )}

          {/* Signatures & Stamps */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-6 sm:pt-8 border-t border-slate-200 text-xs">
            <div>
              <div className="h-10 sm:h-14 border-b border-dashed border-slate-300"></div>
              <p className="text-[11px] font-bold text-slate-700 mt-1.5">Authorized Operations Officer Sign & Stamp</p>
            </div>
            <div>
              <div className="h-10 sm:h-14 border-b border-dashed border-slate-300"></div>
              <p className="text-[11px] font-bold text-slate-700 mt-1.5">Consignee Receiving Signature & Date</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
