-- Tabel untuk memanajemen dapur dan kapasitasnya
CREATE TABLE IF NOT EXISTS kitchens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(255) NOT NULL,
  lokasi VARCHAR(255) NOT NULL,
  kapasitas_porsi_harian INT NOT NULL
);

-- Tabel untuk menyimpan rencana produksi harian
CREATE TABLE IF NOT EXISTS production_plans (
  id INT AUTO_INCREMENT PRIMARY KEY,
  menu_id INT NOT NULL,
  kitchen_id INT NOT NULL,
  jumlah_porsi INT NOT NULL,
  tanggal DATE NOT NULL,
  status ENUM('Pending', 'Cooking', 'Ready', 'Cancelled') DEFAULT 'Pending',
  suhu_akhir DECIMAL(5,2) DEFAULT NULL,
  catatan_qc TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (kitchen_id) REFERENCES kitchens(id) ON DELETE CASCADE
);

-- Tabel untuk log history dan tracking setiap plan
CREATE TABLE IF NOT EXISTS production_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan_id INT NOT NULL,
  pesan TEXT NOT NULL,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (plan_id) REFERENCES production_plans(id) ON DELETE CASCADE
);

-- Mock Data untuk kitchens
INSERT INTO kitchens (nama, lokasi, kapasitas_porsi_harian) VALUES
('Dapur Pusat Jakarta', 'Jakarta Selatan', 2000),
('Dapur Cabang Bandung', 'Bandung Pusat', 1000),
('Dapur Satelit Depok', 'Depok', 500);
