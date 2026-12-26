# 😴 SleepTracker

**Theo dõi giấc ngủ** — Lịch sử giấc ngủ, chất lượng, xu hướng tuần, lịch sử.

## Tính năng

### 📊 Dashboard
- 4 thẻ thống kê: Trung bình / Chuỗi ngày / Giấc tốt nhất / Chất lượng TB
- 📈 Biểu đồ tuần (7 ngày, giờ ngủ)
- ⭐ 5 giấc gần nhất với stars

### 📜 Lịch sử
- 🔍 Tìm theo ngày/ghi chú/giờ
- 🔃 Sắp xếp: mới nhất / dài nhất / chất lượng
- 🗑️ Xóa giấc ngủ

### ➕ Ghi giấc ngủ
- Form: ngày, giờ ngủ, giờ thức, chất lượng (1-5), ghi chú
- Live duration preview
- Sửa entry cũ

## Cấu trúc
```
sleep-tracker/
├── index.html        # SPA 3 views (Dashboard / History / Log)
├── style.css         # Design system (lavender night)
├── app.js            # State, render, preview
├── js/
│   ├── utils.js      # Pure helpers (duration calc, validation)
│   └── data.js       # Seed entries (last 7 days)
├── tests/            # 16 tests (node:test)
├── package.json
├── LICENSE
├── .gitignore
└── README.md
```

## Chạy test
```bash
npm test
```

**16 tests pass** ✓

## Dữ liệu localStorage
Key `sleep-tracker:state:v1` — JSON: `{ version, entries[] }`.

## License
MIT — xem file [LICENSE](./LICENSE).
