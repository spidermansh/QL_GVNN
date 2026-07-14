// Nhãn tiếng Việt cho trạng thái HV — dùng cả client & server.
export function statusLabel(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "Đang học";
    case "STOPPED":
      return "Đã ngưng";
    default:
      return status;
  }
}

export const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Đang học" },
  { value: "STOPPED", label: "Đã ngưng" },
];
