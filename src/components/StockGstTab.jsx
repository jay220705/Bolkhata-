import { FileDown, FileSpreadsheet, AlertCircle, Plus, Minus, Receipt } from 'lucide-react';
import { computeGstSlabSummary, exportDailyGstCsv, exportDailyGstPdf } from '../utils/exportGst.js';
import { formatInr } from '../utils/whatsapp.js';

export default function StockGstTab({
  inventory,
  transactions,
  summary,
  shopName,
  gstin,
  onAdjustStock,
}) {
  const slabs = computeGstSlabSummary(transactions, summary?.date_key);
  const lowStockItems = inventory.filter((i) => i.stock_qty <= i.low_stock_threshold);
  const sortedInventory = [...inventory].sort((a, b) => {
    const aLow = a.stock_qty <= a.low_stock_threshold ? 0 : 1;
    const bLow = b.stock_qty <= b.low_stock_threshold ? 0 : 1;
    return aLow - bLow || a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-4">
      {/* Daily GST Summary & One-Click CSV/PDF Export */}
      <section className="bg-white rounded-3xl border-2 border-emerald-200 p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-900 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-[20px] font-extrabold text-slate-950 leading-tight">
                Daily GST Summary
              </h2>
              <p className="text-[14px] text-slate-600">
                GSTIN: {gstin} • {summary?.txn_count ?? 0} bills today
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[13px] font-bold text-slate-500 block">GST Today</span>
            <span className="text-[22px] font-extrabold text-emerald-900 tabular-nums">
              {formatInr(summary?.gst_collected ?? 0)}
            </span>
          </div>
        </div>

        {/* GST Slab Table */}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left border-collapse text-[15px]">
            <thead>
              <tr className="border-b-2 border-slate-200 text-slate-600 text-[13px] uppercase">
                <th className="py-1.5 pr-2">Slab</th>
                <th className="py-1.5 px-2">Taxable</th>
                <th className="py-1.5 px-2">CGST</th>
                <th className="py-1.5 px-2">SGST</th>
                <th className="py-1.5 pl-2 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {slabs.map((s) => (
                <tr key={s.rate}>
                  <td className="py-2 pr-2 font-extrabold text-slate-900">{s.rate}%</td>
                  <td className="py-2 px-2 text-slate-700">{formatInr(s.taxable)}</td>
                  <td className="py-2 px-2 text-slate-700">{formatInr(s.cgst)}</td>
                  <td className="py-2 px-2 text-slate-700">{formatInr(s.sgst)}</td>
                  <td className="py-2 pl-2 text-right font-bold text-slate-900">
                    {formatInr(s.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* One-Click CSV / PDF Export */}
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => exportDailyGstCsv({ transactions, summary, shopName, gstin })}
            className="min-h-[52px] px-4 rounded-2xl bg-[#0F5132] hover:bg-[#0B3D26] text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-sm"
          >
            <FileSpreadsheet className="w-5 h-5" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportDailyGstPdf({ transactions, summary, shopName, gstin })}
            className="min-h-[52px] px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-[16px] flex items-center justify-center gap-2 shadow-sm"
          >
            <FileDown className="w-5 h-5" />
            <span>Export PDF</span>
          </button>
        </div>
      </section>

      {/* Low Stock Banner */}
      {lowStockItems.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 text-red-950 flex items-center gap-2.5">
          <AlertCircle className="w-6 h-6 text-red-700 shrink-0" />
          <p className="text-[16px] font-extrabold">
            {lowStockItems.length} item{lowStockItems.length > 1 ? 's' : ''} low in stock — order soon!
          </p>
        </div>
      )}

      {/* Inventory Cards */}
      <section className="space-y-2.5">
        <h3 className="text-[18px] font-extrabold text-slate-900 px-1">
          Kirana Stock ({inventory.length} SKUs)
        </h3>
        {sortedInventory.map((item) => {
          const isLow = item.stock_qty <= item.low_stock_threshold;
          return (
            <div
              key={item.sku_id}
              className={`bg-white rounded-3xl border-2 p-3.5 shadow-sm flex items-center justify-between gap-2 ${
                isLow ? 'border-red-400 bg-red-50/30' : 'border-slate-200'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-[19px] font-extrabold text-slate-950">
                    {item.name}
                  </h4>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[13px] font-extrabold ${
                      isLow
                        ? 'bg-red-100 text-red-900 border border-red-300'
                        : 'bg-emerald-100 text-emerald-900'
                    }`}
                  >
                    {isLow ? 'Low Stock' : 'In Stock'}
                  </span>
                </div>
                <p className="text-[15px] text-slate-600 mt-0.5">
                  {formatInr(item.unit_price)}/{item.unit} • GST {item.gst_rate}%
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onAdjustStock(item.sku_id, -1)}
                  aria-label={`Decrease ${item.short_name} stock`}
                  className="min-w-[48px] min-h-[48px] rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center"
                >
                  <Minus className="w-5 h-5" />
                </button>
                <div className="min-w-[68px] text-center">
                  <span
                    className={`text-[20px] font-extrabold tabular-nums block leading-none ${
                      isLow ? 'text-red-700' : 'text-slate-950'
                    }`}
                  >
                    {item.stock_qty}
                  </span>
                  <span className="text-[13px] font-bold text-slate-600">
                    {item.unit}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onAdjustStock(item.sku_id, 5)}
                  aria-label={`Restock +5 ${item.short_name}`}
                  className="min-w-[48px] min-h-[48px] rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 flex items-center justify-center font-bold"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
