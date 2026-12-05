import ExcelJS from "exceljs";
import type { AreaResponse } from "../types/area.ts";
import type { ContractResponse } from "../types/contract.ts";
import type { RoomResponse } from "../types/room.ts";
import type { UtilitySheetItemResponse } from "../types/utility.ts";

export interface ExportAreaExcelParams {
  area: AreaResponse;
  month: number;
  year: number;
  scope: "area" | "room";
  selectedRoomId?: number | null;
  elecUnitPrice: number;
  waterUnitPrice: number;
  items: UtilitySheetItemResponse[];
  rooms: RoomResponse[];
  contracts: ContractResponse[];
}

const FONT_NAME = "Times New Roman";

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF000000" } },
  left: { style: "thin", color: { argb: "FF000000" } },
  bottom: { style: "thin", color: { argb: "FF000000" } },
  right: { style: "thin", color: { argb: "FF000000" } },
};

const GREEN_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFA9D08E" },
};

const HEADER_SUB_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF9FAFB" },
};

const SUMMARY_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFFF7ED" },
};

function sanitizeFilePart(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function downloadWorkbookBuffer(buffer: ArrayBuffer, fileName: string) {
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Xuất file Excel doanh thu & chỉ số điện nước theo mẫu của TroEasy.
 */
export async function exportAreaRevenueExcel({
  area,
  month,
  year,
  scope,
  selectedRoomId,
  elecUnitPrice,
  waterUnitPrice,
  items,
  rooms,
  contracts,
}: ExportAreaExcelParams): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TroEasy";
  workbook.created = new Date();

  const sheetName = `tháng ${month}.${year}`;
  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  // Lập map phòng & hợp đồng active để fallback nếu backend chưa restart
  const roomMap = new Map<number, RoomResponse>();
  for (const r of rooms) {
    roomMap.set(Number(r.id), r);
  }

  const activeContractByRoom = new Map<number, ContractResponse>();
  for (const c of contracts) {
    if (c.status === "active" && !activeContractByRoom.has(Number(c.roomId))) {
      activeContractByRoom.set(Number(c.roomId), c);
    }
  }

  // Lọc và sắp xếp danh sách dòng theo phòng
  const targetItems = (
    scope === "room" && selectedRoomId
      ? items.filter((it) => Number(it.roomId) === Number(selectedRoomId))
      : items
  )
    .slice()
    .sort((a, b) => a.roomCode.localeCompare(b.roomCode, "vi", { numeric: true }));

  const selectedRoomObj =
    scope === "room" && selectedRoomId ? roomMap.get(Number(selectedRoomId)) : undefined;

  // Cấu hình độ rộng cột A -> L (12 cột)
  sheet.columns = [
    { key: "roomCode", width: 13 },    // A: SỐ PHÒNG
    { key: "roomPrice", width: 15 },   // B: TIỀN PHÒNG
    { key: "elecOld", width: 12 },     // C: ĐIỆN - CHỈ SỐ CŨ
    { key: "elecNew", width: 12 },     // D: ĐIỆN - CHỈ SỐ MỚI
    { key: "elecUsage", width: 11 },   // E: ĐIỆN - SỐ DÙNG
    { key: "elecAmount", width: 15 },  // F: TIỀN ĐIỆN
    { key: "waterOld", width: 12 },    // G: NƯỚC - CHỈ SỐ CŨ
    { key: "waterNew", width: 12 },    // H: NƯỚC - CHỈ SỐ MỚI
    { key: "waterUsage", width: 11 },  // I: NƯỚC - SỐ DÙNG
    { key: "waterAmount", width: 15 }, // J: TIỀN NƯỚC
    { key: "totalAmount", width: 18 }, // K: TỔNG TIỀN
    { key: "notes", width: 24 },       // L: GHI CHÚ
  ];

  const monthStr = String(month).padStart(2, "0");

  // Row 1: Tiêu đề lớn
  sheet.mergeCells("A1:L1");
  const titleCell = sheet.getCell("A1");
  titleCell.value =
    scope === "room" && selectedRoomObj
      ? `DOANH THU THÁNG ${monthStr}/${year} - ${area.name.toUpperCase()} (${selectedRoomObj.name.toUpperCase()})`
      : `DOANH THU THÁNG ${monthStr}/${year} - ${area.name.toUpperCase()}`;
  titleCell.font = {
    name: FONT_NAME,
    size: 14,
    bold: true,
    italic: true,
    color: { argb: "FF000000" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(1).height = 26;

  // Row 2: Thông tin khu / đơn giá áp dụng
  sheet.mergeCells("A2:L2");
  const subTitleParts = [
    area.address ? area.address.toUpperCase() : null,
    `ĐIỆN: ${elecUnitPrice.toLocaleString("vi-VN")} Đ/KWH`,
    `NƯỚC: ${waterUnitPrice.toLocaleString("vi-VN")} Đ/M³`,
  ].filter(Boolean);
  const subTitleCell = sheet.getCell("A2");
  subTitleCell.value = subTitleParts.join(" · ");
  subTitleCell.font = {
    name: FONT_NAME,
    size: 11,
    bold: true,
    italic: true,
    color: { argb: "FF000000" },
  };
  subTitleCell.alignment = { vertical: "middle", horizontal: "center" };
  sheet.getRow(2).height = 22;

  for (let r = 1; r <= 2; r++) {
    for (let c = 1; c <= 12; c++) {
      sheet.getRow(r).getCell(c).border = THIN_BORDER;
    }
  }

  // Row 3 & Row 4: Header bảng theo đúng mẫu
  sheet.mergeCells("A3:A4");
  sheet.getCell("A3").value = "SỐ PHÒNG";

  sheet.mergeCells("B3:B4");
  sheet.getCell("B3").value = "TIỀN PHÒNG";

  sheet.mergeCells("C3:E3");
  sheet.getCell("C3").value = "CHỈ SỐ ĐIỆN";
  sheet.getCell("C4").value = "CHỈ SỐ CŨ";
  sheet.getCell("D4").value = "CHỈ SỐ MỚI";
  sheet.getCell("E4").value = "SỐ DÙNG";

  sheet.mergeCells("F3:F4");
  sheet.getCell("F3").value = "TIỀN ĐIỆN";

  sheet.mergeCells("G3:I3");
  sheet.getCell("G3").value = "CHỈ SỐ NƯỚC";
  sheet.getCell("G4").value = "CHỈ SỐ CŨ";
  sheet.getCell("H4").value = "CHỈ SỐ MỚI";
  sheet.getCell("I4").value = "SỐ DÙNG";

  sheet.mergeCells("J3:J4");
  sheet.getCell("J3").value = "TIỀN NƯỚC";

  sheet.mergeCells("K3:K4");
  sheet.getCell("K3").value = "TỔNG TIỀN";

  sheet.mergeCells("L3:L4");
  sheet.getCell("L3").value = "GHI CHÚ";

  sheet.getRow(3).height = 22;
  sheet.getRow(4).height = 28;

  for (let r = 3; r <= 4; r++) {
    const row = sheet.getRow(r);
    for (let c = 1; c <= 12; c++) {
      const cell = row.getCell(c);
      cell.border = THIN_BORDER;
      cell.alignment = {
        vertical: "middle",
        horizontal: "center",
        wrapText: true,
      };

      const isGreenCol = c === 2 || c === 6 || c === 10;
      const isTotalCol = c === 11;

      if (isGreenCol) {
        cell.fill = GREEN_FILL;
      } else if (r === 4 || c === 3 || c === 7) {
        cell.fill = HEADER_SUB_FILL;
      }

      if (isTotalCol) {
        cell.font = {
          name: FONT_NAME,
          size: 13,
          bold: true,
          italic: true,
          color: { argb: "FFCC0000" },
        };
      } else if (c === 12) {
        cell.font = {
          name: FONT_NAME,
          size: 10,
          bold: true,
          italic: true,
          color: { argb: "FF000000" },
        };
      } else {
        cell.font = {
          name: FONT_NAME,
          size: 10,
          bold: true,
          color: { argb: "FF000000" },
        };
      }
    }
  }

  // Các dòng dữ liệu (bắt đầu từ Row 5)
  const startDataRow = 5;
  let sumRent = 0;
  let sumElecUsage = 0;
  let sumElecAmount = 0;
  let sumWaterUsage = 0;
  let sumWaterAmount = 0;
  let sumTotalAmount = 0;

  targetItems.forEach((item, index) => {
    const rowNum = startDataRow + index;
    const row = sheet.getRow(rowNum);
    row.height = 22;

    const roomObj = roomMap.get(Number(item.roomId));
    const activeContract = activeContractByRoom.get(Number(item.roomId));
    const hasContractOrRenting =
      item.roomStatus === "renting" ||
      Boolean(item.contractId) ||
      Boolean(activeContract);

    // Chỉ điền tiền phòng nếu phòng đang thuê / có hợp đồng / đã ghi chỉ số
    const resolvedRent =
      hasContractOrRenting || item.isRecorded
        ? (item.roomPrice ?? activeContract?.rentalPrice ?? roomObj?.price ?? null)
        : null;

    const elecOldVal =
      item.isRecorded || item.prevPeriod
        ? Number(item.electricity?.oldIndex ?? 0)
        : null;
    const elecNewVal =
      item.isRecorded &&
      item.electricity?.newIndex !== null &&
      item.electricity?.newIndex !== undefined
        ? Number(item.electricity.newIndex)
        : null;

    const waterOldVal =
      item.isRecorded || item.prevPeriod
        ? Number(item.water?.oldIndex ?? 0)
        : null;
    const waterNewVal =
      item.isRecorded &&
      item.water?.newIndex !== null &&
      item.water?.newIndex !== undefined
        ? Number(item.water.newIndex)
        : null;

    const rowElecPrice = Number(item.electricity?.unitPrice ?? elecUnitPrice) || elecUnitPrice;
    const rowWaterPrice = Number(item.water?.unitPrice ?? waterUnitPrice) || waterUnitPrice;

    const elecUsageResult =
      elecOldVal !== null && elecNewVal !== null && elecNewVal >= elecOldVal
        ? elecNewVal - elecOldVal
        : undefined;
    const elecAmountResult =
      elecUsageResult !== undefined ? elecUsageResult * rowElecPrice : undefined;

    const waterUsageResult =
      waterOldVal !== null && waterNewVal !== null && waterNewVal >= waterOldVal
        ? waterNewVal - waterOldVal
        : undefined;
    const waterAmountResult =
      waterUsageResult !== undefined ? waterUsageResult * rowWaterPrice : undefined;

    const hasAnyAmount =
      resolvedRent !== null ||
      elecAmountResult !== undefined ||
      waterAmountResult !== undefined;
    const totalAmountResult = hasAnyAmount
      ? (resolvedRent ?? 0) + (elecAmountResult ?? 0) + (waterAmountResult ?? 0)
      : undefined;

    if (resolvedRent !== null) sumRent += Number(resolvedRent) || 0;
    if (elecUsageResult !== undefined) sumElecUsage += elecUsageResult;
    if (elecAmountResult !== undefined) sumElecAmount += elecAmountResult;
    if (waterUsageResult !== undefined) sumWaterUsage += waterUsageResult;
    if (waterAmountResult !== undefined) sumWaterAmount += waterAmountResult;
    if (totalAmountResult !== undefined) sumTotalAmount += totalAmountResult;

    // Cột A: SỐ PHÒNG
    const cellA = row.getCell(1);
    cellA.value = item.roomCode;
    cellA.font = { name: FONT_NAME, size: 12, bold: true, color: { argb: "FF000000" } };
    cellA.alignment = { vertical: "middle", horizontal: "center" };

    // Cột B: TIỀN PHÒNG (nền xanh)
    const cellB = row.getCell(2);
    cellB.value = resolvedRent;
    cellB.numFmt = "#,##0";
    cellB.fill = GREEN_FILL;
    cellB.font = { name: FONT_NAME, size: 11, italic: true, color: { argb: "FF000000" } };
    cellB.alignment = { vertical: "middle", horizontal: "center" };

    // Cột C: ĐIỆN CŨ
    const cellC = row.getCell(3);
    cellC.value = elecOldVal;
    cellC.numFmt = "#,##0";
    cellC.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellC.alignment = { vertical: "middle", horizontal: "center" };

    // Cột D: ĐIỆN MỚI
    const cellD = row.getCell(4);
    cellD.value = elecNewVal;
    cellD.numFmt = "#,##0";
    cellD.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellD.alignment = { vertical: "middle", horizontal: "center" };

    // Cột E: ĐIỆN SỐ DÙNG (Công thức Excel)
    const cellE = row.getCell(5);
    cellE.value = {
      formula: `IF(AND(ISNUMBER(C${rowNum}),ISNUMBER(D${rowNum})),D${rowNum}-C${rowNum},"")`,
      result: elecUsageResult ?? "",
    };
    cellE.numFmt = "#,##0";
    cellE.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellE.alignment = { vertical: "middle", horizontal: "center" };

    // Cột F: TIỀN ĐIỆN (nền xanh, công thức Excel = Số dùng * Đơn giá điện)
    const cellF = row.getCell(6);
    cellF.value = {
      formula: `IF(ISNUMBER(E${rowNum}),E${rowNum}*${rowElecPrice},"")`,
      result: elecAmountResult ?? "",
    };
    cellF.numFmt = "#,##0";
    cellF.fill = GREEN_FILL;
    cellF.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellF.alignment = { vertical: "middle", horizontal: "center" };

    // Cột G: NƯỚC CŨ
    const cellG = row.getCell(7);
    cellG.value = waterOldVal;
    cellG.numFmt = "#,##0";
    cellG.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellG.alignment = { vertical: "middle", horizontal: "center" };

    // Cột H: NƯỚC MỚI
    const cellH = row.getCell(8);
    cellH.value = waterNewVal;
    cellH.numFmt = "#,##0";
    cellH.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellH.alignment = { vertical: "middle", horizontal: "center" };

    // Cột I: NƯỚC SỐ DÙNG (Công thức Excel)
    const cellI = row.getCell(9);
    cellI.value = {
      formula: `IF(AND(ISNUMBER(G${rowNum}),ISNUMBER(H${rowNum})),H${rowNum}-G${rowNum},"")`,
      result: waterUsageResult ?? "",
    };
    cellI.numFmt = "#,##0";
    cellI.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellI.alignment = { vertical: "middle", horizontal: "center" };

    // Cột J: TIỀN NƯỚC (nền xanh, công thức Excel = Số dùng * Đơn giá nước)
    const cellJ = row.getCell(10);
    cellJ.value = {
      formula: `IF(ISNUMBER(I${rowNum}),I${rowNum}*${rowWaterPrice},"")`,
      result: waterAmountResult ?? "",
    };
    cellJ.numFmt = "#,##0";
    cellJ.fill = GREEN_FILL;
    cellJ.font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    cellJ.alignment = { vertical: "middle", horizontal: "center" };

    // Cột K: TỔNG TIỀN (đỏ, in đậm nghiêng)
    const cellK = row.getCell(11);
    cellK.value = {
      formula: `IF(OR(ISNUMBER(B${rowNum}),ISNUMBER(F${rowNum}),ISNUMBER(J${rowNum})),IF(ISNUMBER(B${rowNum}),B${rowNum},0)+IF(ISNUMBER(F${rowNum}),F${rowNum},0)+IF(ISNUMBER(J${rowNum}),J${rowNum},0),"")`,
      result: totalAmountResult ?? "",
    };
    cellK.numFmt = "#,##0";
    cellK.font = {
      name: FONT_NAME,
      size: 13,
      bold: true,
      italic: true,
      color: { argb: "FFCC0000" },
    };
    cellK.alignment = { vertical: "middle", horizontal: "center" };

    // Cột L: GHI CHÚ (trống nếu không có dữ liệu)
    const cellL = row.getCell(12);
    cellL.value = item.notes && item.notes.trim() ? item.notes.trim() : null;
    cellL.font = { name: FONT_NAME, size: 10, italic: true, color: { argb: "FF000000" } };
    cellL.alignment = { vertical: "middle", horizontal: "left", wrapText: true };

    for (let c = 1; c <= 12; c++) {
      row.getCell(c).border = THIN_BORDER;
    }
  });

  // Dòng TỔNG CỘNG cuối bảng (nếu có nhiều hơn 0 dòng)
  if (targetItems.length > 0) {
    const endDataRow = startDataRow + targetItems.length - 1;
    const totalRowNum = endDataRow + 1;
    const totalRow = sheet.getRow(totalRowNum);
    totalRow.height = 24;

    totalRow.getCell(1).value = "TỔNG";
    totalRow.getCell(1).font = { name: FONT_NAME, size: 11, bold: true, color: { argb: "FF000000" } };
    totalRow.getCell(1).alignment = { vertical: "middle", horizontal: "center" };

    const sumCols: Array<{ col: number; letter: string; result: number; isRed?: boolean }> = [
      { col: 2, letter: "B", result: sumRent },
      { col: 5, letter: "E", result: sumElecUsage },
      { col: 6, letter: "F", result: sumElecAmount },
      { col: 9, letter: "I", result: sumWaterUsage },
      { col: 10, letter: "J", result: sumWaterAmount },
      { col: 11, letter: "K", result: sumTotalAmount, isRed: true },
    ];

    for (const { col, letter, result, isRed } of sumCols) {
      const cell = totalRow.getCell(col);
      cell.value = {
        formula: `SUM(${letter}${startDataRow}:${letter}${endDataRow})`,
        result,
      };
      cell.numFmt = "#,##0";
      cell.font = {
        name: FONT_NAME,
        size: isRed ? 13 : 11,
        bold: true,
        italic: Boolean(isRed),
        color: { argb: isRed ? "FFCC0000" : "FF000000" },
      };
      cell.alignment = { vertical: "middle", horizontal: "center" };
    }

    for (let c = 1; c <= 12; c++) {
      const cell = totalRow.getCell(c);
      cell.border = THIN_BORDER;
      cell.fill = SUMMARY_FILL;
    }
  }

  const areaSlug = sanitizeFilePart(area.name) || `Khu_${area.id}`;
  const roomSlug =
    scope === "room" && selectedRoomObj
      ? `_${sanitizeFilePart(selectedRoomObj.name)}`
      : "";
  const fileName = `DoanhThu_${areaSlug}${roomSlug}_T${monthStr}_${year}.xlsx`;

  const buffer = await workbook.xlsx.writeBuffer();
  downloadWorkbookBuffer(buffer as ArrayBuffer, fileName);
  return fileName;
}
