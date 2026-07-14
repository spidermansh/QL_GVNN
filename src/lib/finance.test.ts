import { describe, it, expect } from "vitest";
import {
  tongDaThu,
  gioDaHoc,
  tienDaHoc,
  soDu,
  soBuoiConLai,
  luongGVThang,
  hetHocPhi,
  gioDayGV,
  loiNhuan,
  tySuatLoiNhuan,
  mucCanhBaoSoDu,
  canhBaoNghi,
} from "./finance";

describe("finance — công thức nghiệp vụ", () => {
  it("tongDaThu = Σ amount", () => {
    expect(
      tongDaThu([{ amount: 1_000_000 }, { amount: 260_000 }, { amount: 0 }]),
    ).toBe(1_260_000);
    expect(tongDaThu([])).toBe(0);
  });

  it("B4: HOÀN/ĐIỀU CHỈNH (amount âm) giảm tổng đã thu & số dư", () => {
    // Thu 2.000.000, hoàn 500.000 (âm) -> còn 1.500.000.
    const daThu = tongDaThu([{ amount: 2_000_000 }, { amount: -500_000 }]);
    expect(daThu).toBe(1_500_000);
    // Đã học 1.000.000 -> số dư = 500.000.
    expect(soDu(daThu, 1_000_000)).toBe(500_000);
  });

  it("gioDaHoc chỉ tính buổi attended", () => {
    const ss = [
      { attended: true, hourForStudent: 0.5 },
      { attended: true, hourForStudent: 0.5 },
      { attended: false, hourForStudent: 0.5 },
    ];
    expect(gioDaHoc(ss)).toBe(1.0);
  });

  it("tienDaHoc = giờ × 200.000", () => {
    expect(tienDaHoc(51.8)).toBe(10_360_000);
    expect(tienDaHoc(1)).toBe(200_000);
  });

  it("soDu = đã thu − tiền đã học", () => {
    expect(soDu(12_260_000, 10_360_000)).toBe(1_900_000);
  });

  it("soBuoiConLai = số dư / 100.000", () => {
    expect(soBuoiConLai(1_900_000)).toBe(19);
  });

  it("hetHocPhi khi số dư <= 0", () => {
    expect(hetHocPhi(0)).toBe(true);
    expect(hetHocPhi(-100)).toBe(true);
    expect(hetHocPhi(1)).toBe(false);
  });

  it("luongGVThang = Σ giờ × đơn giá", () => {
    expect(gioDayGV(Array(37).fill({ hourForTeacher: 0.5 }))).toBe(18.5);
    expect(
      luongGVThang(Array(37).fill({ hourForTeacher: 0.5 }), 135_000),
    ).toBe(2_497_500);
  });
});

describe("finance — đối chiếu HV MINH ĐỨC - TIM (kỳ vọng Excel)", () => {
  // Dữ liệu gốc: 106 buổi tham gia, tổng giờ 51.8, đã thu 12.260.000.
  const daThu = 12_260_000;
  const gio = 51.8;

  it("đã thu = 12.260.000", () => {
    expect(daThu).toBe(12_260_000);
  });

  it("tiền đã học ≈ 10.360.000", () => {
    expect(tienDaHoc(gio)).toBe(10_360_000);
  });

  it("số dư ≈ 1.900.000", () => {
    expect(soDu(daThu, tienDaHoc(gio))).toBe(1_900_000);
  });

  it("số buổi còn lại = 19", () => {
    expect(soBuoiConLai(soDu(daThu, tienDaHoc(gio)))).toBe(19);
  });
});

describe("finance — đối chiếu lương GV BELLA tháng 1/2026", () => {
  it("18.5h × 135.000 = 2.497.500", () => {
    const sessions = Array(37).fill({ hourForTeacher: 0.5 }); // 37 × 0.5 = 18.5h
    expect(luongGVThang(sessions, 135_000)).toBe(2_497_500);
  });
});

describe("finance — báo cáo thu-chi-lợi nhuận", () => {
  it("loiNhuan = doanh thu ghi nhận − chi lương", () => {
    expect(loiNhuan(879_000_000, 362_000_000)).toBe(517_000_000);
  });
  it("tySuatLoiNhuan = LN / doanh thu × 100", () => {
    expect(tySuatLoiNhuan(1000, 400)).toBeCloseTo(60, 5);
  });
  it("tySuatLoiNhuan trả 0 khi doanh thu = 0", () => {
    expect(tySuatLoiNhuan(0, 100)).toBe(0);
  });
});

describe("finance — cảnh báo học phí theo số dư", () => {
  it("số dư <= 0 -> đỏ", () => {
    expect(mucCanhBaoSoDu(0)).toBe("do");
    expect(mucCanhBaoSoDu(-100_000)).toBe("do");
  });
  it("0 < số dư <= 500.000 -> vàng (sắp hết)", () => {
    expect(mucCanhBaoSoDu(1)).toBe("vang");
    expect(mucCanhBaoSoDu(500_000)).toBe("vang");
  });
  it("số dư > 500.000 -> không cảnh báo", () => {
    expect(mucCanhBaoSoDu(500_001)).toBe("none");
    expect(mucCanhBaoSoDu(1_900_000)).toBe("none");
  });
});

describe("finance — cảnh báo nghỉ 3 tuần liên tiếp", () => {
  it("cả 3 tuần = 0 giờ -> đỏ", () => {
    expect(canhBaoNghi({ wN: 0, wN1: 0, wN2: 0 })).toBe("do");
  });
  it("tuần N = 0 nhưng N-1 có học -> vàng", () => {
    expect(canhBaoNghi({ wN: 0, wN1: 0.5, wN2: 0 })).toBe("vang");
    expect(canhBaoNghi({ wN: 0, wN1: 0, wN2: 1 })).toBe("vang");
  });
  it("tuần N có học -> không cảnh báo", () => {
    expect(canhBaoNghi({ wN: 0.5, wN1: 0, wN2: 0 })).toBe("none");
    expect(canhBaoNghi({ wN: 1, wN1: 1, wN2: 1 })).toBe("none");
  });
  it("khớp mẫu MINH ĐỨC - TIM (0.5/0.5/0.5) -> none", () => {
    // weekly_warning.json: wN=0.5, wN1=0.5, wN2=0.5, warn3=null
    expect(canhBaoNghi({ wN: 0.5, wN1: 0.5, wN2: 0.5 })).toBe("none");
  });
});
