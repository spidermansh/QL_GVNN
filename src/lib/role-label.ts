// Nhãn tiếng Việt cho vai trò — dùng được ở cả client lẫn server.
export function roleLabel(role: string): string {
  switch (role) {
    case "ADMIN":
      return "Quản trị viên";
    case "ACCOUNTANT":
      return "Kế toán";
    case "ACADEMIC":
      return "Giáo vụ";
    default:
      return role;
  }
}
