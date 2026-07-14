// Cấu hình điều hướng sidebar (9 mục + Dashboard).
export interface NavItem {
  href: string;
  label: string;
  icon: string; // emoji đơn giản, thay bằng icon lib sau
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Bảng điều khiển", icon: "📊" },
  { href: "/hoc-vien", label: "Học viên", icon: "🎓" },
  { href: "/giao-vien", label: "Giáo viên", icon: "👨‍🏫" },
  { href: "/buoi-hoc", label: "Buổi học & Điểm danh", icon: "📝" },
  { href: "/diem-danh", label: "Điểm danh", icon: "✅" },
  { href: "/thu-hoc-phi", label: "Thu học phí", icon: "💰" },
  { href: "/lich-hoc", label: "Lịch học tuần", icon: "📅" },
  { href: "/tkb-mau", label: "TKB mẫu", icon: "🗓️" },
  { href: "/luong-gv", label: "Lương GV", icon: "🧾" },
  { href: "/bao-cao", label: "Báo cáo", icon: "📈" },
  { href: "/canh-bao", label: "Cảnh báo", icon: "🔔" },
  { href: "/nhat-ky", label: "Nhật ký", icon: "📜" },
];
