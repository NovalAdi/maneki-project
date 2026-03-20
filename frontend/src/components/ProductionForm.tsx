import React, { useState, useEffect } from 'react';
import { ChefHat, AlertCircle, CheckCircle2, Factory } from 'lucide-react';
import type { Kitchen, Menu, PreviewResponse } from '../types';

export default function ProductionForm() {
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  
  const [formData, setFormData] = useState({
    menu_id: '',
    kitchen_id: '',
    jumlah_porsi: '',
    tanggal: new Date().toISOString().split('T')[0]
  });

  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Fetch initial data
  useEffect(() => {
    fetch('http://localhost:3001/api/production/kitchens')
      .then(res => res.json())
      .then(data => setKitchens(data))
      .catch(err => console.error(err));

    fetch('http://localhost:3001/api/production/menus')
      .then(res => res.json())
      .then(data => setMenus(data))
      .catch(err => console.error(err));
  }, []);

  // Live preview effect
  useEffect(() => {
    if (formData.menu_id && formData.jumlah_porsi && Number(formData.jumlah_porsi) > 0) {
      const fetchPreview = async () => {
        try {
          const res = await fetch('http://localhost:3001/api/production/plan/preview', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              menu_id: Number(formData.menu_id),
              jumlah_porsi: Number(formData.jumlah_porsi)
            })
          });
          const data = await res.json();
          if (res.ok) {
            setPreview(data);
          }
        } catch (err) {
          console.error("Failed to fetch preview", err);
        }
      };
      
      const timeout = setTimeout(fetchPreview, 300); // debounce
      return () => clearTimeout(timeout);
    } else {
      setPreview(null);
    }
  }, [formData.menu_id, formData.jumlah_porsi]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('http://localhost:3001/api/production/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menu_id: Number(formData.menu_id),
          kitchen_id: Number(formData.kitchen_id),
          jumlah_porsi: Number(formData.jumlah_porsi),
          tanggal: formData.tanggal
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setError(
            `${data.error}. Diminta: ${data.requested}, Tersedia: ${data.available}. \n${data.recommendation}`
          );
        } else {
          setError(data.error || 'Terjadi kesalahan');
        }
      } else {
        setSuccess('Rencana produksi berhasil dibuat!');
        setFormData({ ...formData, jumlah_porsi: '' }); // reset form
      }
    } catch (err) {
      setError('Gagal menghubungi server. Pastikan backend aktif.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError(null);
    setSuccess(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Form Section */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-indigo-100 rounded-xl">
               <Factory className="h-6 w-6 text-indigo-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-800">Buat Rencana Produksi</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Tanggal Produksi</label>
                <input
                  type="date"
                  name="tanggal"
                  required
                  value={formData.tanggal}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Pilih Dapur</label>
                <select
                  name="kitchen_id"
                  required
                  value={formData.kitchen_id}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">-- Pilih Dapur --</option>
                  {kitchens.map(k => (
                    <option key={k.id} value={k.id}>{k.nama} (Kap: {k.kapasitas_porsi_harian})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Menu Resep</label>
                <select
                  name="menu_id"
                  required
                  value={formData.menu_id}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                >
                  <option value="">-- Pilih Menu --</option>
                  {menus.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700">Jumlah Porsi</label>
                <input
                  type="number"
                  name="jumlah_porsi"
                  min="1"
                  required
                  placeholder="Misal: 500"
                  value={formData.jumlah_porsi}
                  onChange={handleChange}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 text-red-700 p-4 rounded-xl flex items-start space-x-3 whitespace-pre-line">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span className="text-sm font-medium">{error}</span>
              </div>
            )}

            {success && (
              <div className="bg-emerald-50 text-emerald-700 p-4 rounded-xl flex items-center space-x-3">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span className="text-sm font-medium">{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !preview?.is_sufficient_overall}
              className={`w-full py-3.5 px-4 rounded-xl text-white font-medium flex justify-center items-center transition-all ${
                loading || !preview?.is_sufficient_overall
                  ? 'bg-slate-300 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-md hover:shadow-lg'
              }`}
            >
              {loading ? 'Menyimpan...' : 'Simpan Rencana Produksi'}
            </button>
          </form>
        </div>
      </div>

      {/* Live Preview Section */}
      <div className="space-y-6">
        <div className="bg-slate-900 rounded-2xl shadow-lg border border-slate-800 p-6 md:p-8 text-white sticky top-8">
          <div className="flex items-center space-x-3 mb-6">
            <ChefHat className="h-6 w-6 text-emerald-400" />
            <h3 className="text-xl font-bold">Live Calculator</h3>
          </div>

          {!preview ? (
            <div className="text-slate-400 text-center py-10 flex flex-col items-center">
              <ChefHat className="h-12 w-12 opacity-20 mb-3" />
              <p className="text-sm">Pilih menu dan masukkan porsi untuk melihat kebutuhan bahan baku secara realtime.</p>
            </div>
          ) : (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="mb-6 pb-6 border-b border-slate-700">
                <h4 className="text-2xl font-bold text-white">{preview.menuName}</h4>
                <p className="text-emerald-400 font-medium">{preview.portions} Porsi</p>
              </div>

              <div className="space-y-4">
                <p className="text-sm font-semibold tracking-wider text-slate-400 uppercase">Kebutuhan Bahan Baku</p>
                <div className="space-y-3">
                  {preview.materials.map((mat) => (
                    <div key={mat.id} className="bg-slate-800 rounded-xl p-4 flex justify-between items-center group hover:bg-slate-750 transition-colors">
                      <div>
                        <p className="font-medium text-slate-200">{mat.name}</p>
                        <p className="text-xs text-slate-400 mt-1">Stok: {mat.available_stock} {mat.unit}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-white">{mat.required} <span className="text-xs text-slate-400">{mat.unit}</span></p>
                        {mat.is_sufficient ? (
                          <span className="inline-flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-1 rounded-full mt-1.5 uppercase tracking-wide">
                            <CheckCircle2 className="h-3 w-3 mr-1" /> Cukup
                          </span>
                        ) : (
                          <span className="inline-flex items-center text-[10px] font-bold text-red-400 bg-red-400/10 px-2 py-1 rounded-full mt-1.5 uppercase tracking-wide">
                            <AlertCircle className="h-3 w-3 mr-1" /> Kurang
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              
              {!preview.is_sufficient_overall && (
                 <div className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-3">
                   <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                   <p className="text-sm text-red-200 leading-relaxed font-medium">Beberapa bahan baku tidak mencukupi. Produksi tidak dapat dilanjutkan sebelum stok ditambah.</p>
                 </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
