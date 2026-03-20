import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Clock, Flame, CheckCircle2, RotateCw } from 'lucide-react';
import type { DashboardKitchen, Menu } from '../types';
import QCTracking from './QCTracking';

export default function MonitoringDashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardKitchen[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      setRefreshing(true);
      const [dashRes, menuRes] = await Promise.all([
        fetch('http://localhost:3001/api/production/dashboard'),
        fetch('http://localhost:3001/api/production/menus')
      ]);

      if (dashRes.ok && menuRes.ok) {
        setDashboardData(await dashRes.json());
        setMenus(await menuRes.json());
      }
    } catch (err) {
      console.error("Gagal menarik data dashboard");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
    // Poll every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleStatusChange = async (planId: number, status: string) => {
    try {
      await fetch(`http://localhost:3001/api/production/plan/${planId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const getMenuName = (menuId: number) => {
    const menu = menus.find(m => m.id === menuId);
    return menu ? menu.name : `Menu ${menuId}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 flex items-center">
            <LayoutDashboard className="h-6 w-6 mr-2 text-indigo-500" /> Live Monitoring
          </h2>
          <p className="text-sm text-slate-500 mt-1">Pantau status produksi dan kapasitas seluruh dapur.</p>
        </div>
        
        <button 
          onClick={fetchData} 
          disabled={refreshing}
          className="flex items-center space-x-2 px-4 py-2 bg-white border border-slate-200 shadow-sm rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
        >
          <RotateCw className={`h-4 w-4 ${refreshing ? 'animate-spin text-emerald-500' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {dashboardData.map((kitchen) => (
          <div key={kitchen.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
            {/* Header / Progress Bar */}
            <div className="p-6 border-b border-slate-100 bg-slate-50">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-800">{kitchen.nama}</h3>
                  <p className="text-xs text-slate-500 font-medium">{kitchen.lokasi}</p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-slate-800">{kitchen.total_used_today}</span>
                  <span className="text-sm text-slate-500 font-medium"> / {kitchen.kapasitas_porsi_harian}</span>
                </div>
              </div>

              {/* Progress Bar Widget */}
              <div className="relative pt-1 w-full">
                <div className="flex mb-2 items-center justify-between">
                  <div>
                    <span className="text-xs font-semibold inline-block text-indigo-600 uppercase">
                      Beban Kerja
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-semibold inline-block text-indigo-600">
                      {kitchen.utilization_percentage}%
                    </span>
                  </div>
                </div>
                <div className="overflow-hidden h-2.5 mb-4 text-xs flex rounded-full bg-slate-200">
                  <div 
                    style={{ width: `${Math.min(kitchen.utilization_percentage, 100)}%` }} 
                    className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${
                      kitchen.utilization_percentage >= 90 ? 'bg-red-500' : 
                      kitchen.utilization_percentage >= 70 ? 'bg-amber-500' : 'bg-indigo-500'
                    }`}
                  ></div>
                </div>
              </div>
            </div>

            {/* Active Plans List */}
            <div className="p-6 flex-grow bg-white">
              <h4 className="text-sm font-bold text-slate-700 mb-4 tracking-wide">Rencana Produksi Hari Ini</h4>
              
              {kitchen.active_plans.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-400 text-sm">Tidak ada produksi aktif saat ini.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {kitchen.active_plans.map((plan) => (
                    <div key={plan.id} className="border border-slate-100 rounded-xl p-4 shadow-sm relative overflow-hidden">
                      {/* Status Indicator Bar */}
                      <div className={`absolute top-0 left-0 w-1.5 h-full ${
                        plan.status === 'Ready' ? 'bg-emerald-500' : 
                        plan.status === 'Cooking' ? 'bg-amber-400' : 'bg-slate-300'
                      }`}></div>
                      
                      <div className="ml-2">
                        <div className="flex justify-between items-start mb-1">
                          <p className="font-bold text-slate-800">{getMenuName(plan.menu_id)}</p>
                          <span className="text-xs font-bold px-2 py-1 rounded bg-slate-100 text-slate-600">
                            {plan.jumlah_porsi} Porsi
                          </span>
                        </div>
                        
                        <div className="flex items-center space-x-2 mt-2">
                          {plan.status === 'Pending' && (
                            <span className="inline-flex items-center text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                              <Clock className="w-3 h-3 mr-1" /> Pending
                            </span>
                          )}
                          {plan.status === 'Cooking' && (
                            <span className="inline-flex items-center text-xs font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded">
                              <Flame className="w-3 h-3 mr-1" /> Sedang Dimasak
                            </span>
                          )}
                          {plan.status === 'Ready' && (
                            <span className="inline-flex items-center text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                              <CheckCircle2 className="w-3 h-3 mr-1" /> Selesai & Ready
                            </span>
                          )}
                          
                          {plan.suhu_akhir && (
                            <span className="text-xs font-medium text-slate-500 ml-auto">
                              Suhu QC: {plan.suhu_akhir}°C
                            </span>
                          )}
                        </div>

                        {/* Action Buttons */}
                        {plan.status === 'Pending' && (
                          <div className="mt-4 pt-4 border-t border-slate-100 flex justify-end">
                            <button 
                              onClick={() => handleStatusChange(plan.id, 'Cooking')}
                              className="text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-700 py-1.5 px-3 rounded shadow-sm transition-colors"
                            >
                              Mulai Masak
                            </button>
                          </div>
                        )}
                        
                        {/* QC Tracker when Cooking */}
                        {plan.status === 'Cooking' && (
                          <div className="mt-4 border-t border-slate-100 pt-2">
                            <QCTracking 
                              planId={plan.id} 
                              menuName={getMenuName(plan.menu_id)}
                              onSuccess={fetchData} 
                            />
                          </div>
                        )}
                        
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
