import React, { useState } from 'react';
import { Thermometer, CheckCircle2 } from 'lucide-react';

interface QCTrackingProps {
  planId: number;
  menuName: string;
  onSuccess: () => void;
}

export default function QCTracking({ planId, menuName, onSuccess }: QCTrackingProps) {
  const [suhu, setSuhu] = useState('');
  const [catatan, setCatatan] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suhu) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`http://localhost:3001/api/production/plan/${planId}/qc`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          suhu_akhir: Number(suhu),
          catatan_qc: catatan
        })
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Gagal update QC');
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl">
      <div className="flex items-center space-x-2 mb-3">
        <Thermometer className="h-4 w-4 text-orange-500" />
        <h5 className="text-sm font-bold text-slate-800">Quality Control (QC)</h5>
      </div>
      
      <p className="text-xs text-slate-500 mb-3">Pastikan suhu akhir {menuName} sesuai standar sebelum status Ready.</p>

      <div className="space-y-3">
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Suhu Akhir (°C)</label>
          <input
            type="number"
            step="0.1"
            required
            value={suhu}
            onChange={(e) => setSuhu(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
            placeholder="Misal: 75.5"
          />
        </div>
        
        <div>
          <label className="text-xs font-semibold text-slate-700 block mb-1">Catatan QC (Opsional)</label>
          <input
            type="text"
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:ring-2 focus:ring-emerald-500 outline-none"
            placeholder="Aroma baik, warna pas..."
          />
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={loading || !suhu}
          className={`w-full py-2 px-3 text-xs font-bold text-white rounded-lg flex items-center justify-center transition-colors ${
            loading || !suhu ? 'bg-slate-300' : 'bg-emerald-600 hover:bg-emerald-700'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 mr-1.5" />
          {loading ? 'Menyimpan...' : 'Lolos QC & Ready'}
        </button>
      </div>
    </form>
  );
}
