import { useState, useEffect } from 'react';
import { ChefHat, LayoutDashboard } from 'lucide-react';
import ProductionForm from './components/ProductionForm';
import MonitoringDashboard from './components/MonitoringDashboard';

function App() {
  const [activeTab, setActiveTab] = useState<'plan' | 'monitor'>('monitor');

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-3">
              <ChefHat className="h-8 w-8 text-emerald-400" />
              <span className="text-xl font-bold text-white tracking-tight">Maneki SCM</span>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Manajemen Produksi & Multi Dapur</h1>
          <p className="mt-2 text-sm text-slate-500">Atur rencana masak, pantau stok bahan, dan monitoring performa dapur secara real-time.</p>
        </div>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('monitor')}
              className={`${
                activeTab === 'monitor'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors duration-200`}
            >
              <LayoutDashboard className="h-4 w-4" />
              <span>Monitoring Dapur</span>
            </button>
            <button
              onClick={() => setActiveTab('plan')}
              className={`${
                activeTab === 'plan'
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 transition-colors duration-200`}
            >
              <ChefHat className="h-4 w-4" />
              <span>Perencanaan Produksi</span>
            </button>
          </nav>
        </div>

        {/* Content */}
        <div className="transition-all duration-300">
          {activeTab === 'plan' ? <ProductionForm /> : <MonitoringDashboard />}
        </div>
      </div>
    </div>
  );
}

export default App;
