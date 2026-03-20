export interface Kitchen {
  id: number;
  nama: string;
  lokasi: string;
  kapasitas_porsi_harian: number;
}

export interface Menu {
  id: number;
  name: string;
}

export interface MaterialCalc {
  id: number;
  name: string;
  required: number;
  unit: string;
  available_stock: number;
  is_sufficient: boolean;
}

export interface PreviewResponse {
  menuName: string;
  portions: number;
  is_sufficient_overall: boolean;
  materials: MaterialCalc[];
}

export interface DashboardKitchen extends Kitchen {
  total_used_today: number;
  utilization_percentage: number;
  active_plans: ProductionPlan[];
}

export interface ProductionPlan {
  id: number;
  menu_id: number;
  kitchen_id: number;
  jumlah_porsi: number;
  tanggal: string;
  status: 'Pending' | 'Cooking' | 'Ready' | 'Cancelled';
  suhu_akhir: number | null;
  catatan_qc: string | null;
  created_at: string;
}
