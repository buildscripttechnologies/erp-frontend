import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getCompressedImageFromPDF } from "./imageCompress";
import { calculateCostingTotals } from "./costing";

const toNumber = (value) => Number(value) || 0;
const decimal = (value) => toNumber(value).toFixed(3);

export const generateSample = async (
  SampleData,
  letterpadUrl,
  {
    includeProductDetails = true,
    includeRawMaterialConsumption = true,
  } = {}
) => {
  const doc = new jsPDF("portrait", "mm", "a4");
  const margin = 6;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Load both pages of lp2.pdf
  const lp2Page1 = await getCompressedImageFromPDF(letterpadUrl, 0);
  const lp2Page2 = await getCompressedImageFromPDF(letterpadUrl, 1);

  // Helper to draw lp2 background
  const addBackground = (pageNo) => {
    if (pageNo === "first") {
      doc.addImage(lp2Page1, "PNG", 0, 0, pageWidth, pageHeight);
    } else if (pageNo === "last") {
      doc.addImage(lp2Page2, "PNG", 0, 0, pageWidth, pageHeight);
    } else {
      doc.addImage(lp2Page1, "PNG", 0, 0, pageWidth, pageHeight);
    }
  };

  // --- Page 1 ---
  addBackground("first");
  doc.setTextColor("black");
  doc.setFont("helvetica", "bold");
  doc.text(`${SampleData.sampleNo + " Details"}`, pageWidth / 2, 47, {
    align: "center",
  });

  let y = 54;

  // --- Top Details Table ---
  autoTable(doc, {
    startY: y + 2,
    margin: { left: margin },
    tableWidth: pageWidth - margin * 2, // full width
    theme: "grid",
    body: [
      [
        { content: "Sample No. / Edit ID:", styles: { fontStyle: "bold" } },
        SampleData.sampleNo || "",
        { content: "Finished SKU Code:", styles: { fontStyle: "bold" } },
        SampleData.product?.skuCode || SampleData.product?.name || "",
      ],
      [
        { content: "Party Name:", styles: { fontStyle: "bold" } },
        SampleData.partyName || "",
        { content: "Product Name:", styles: { fontStyle: "bold" } },
        SampleData.product?.name || "",
      ],
      [
        { content: "Order Qty:", styles: { fontStyle: "bold" } },
        SampleData.orderQty || "",
        { content: "Product Size:", styles: { fontStyle: "bold" } },
        `${SampleData.height ?? 0} x ${SampleData.width ?? 0} x ${
          SampleData.depth ?? 0
        } (In)`,
      ],
      [
        { content: "Date:", styles: { fontStyle: "bold" } },
        new Date(SampleData.date || Date.now()).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
        { content: "Prepared By:", styles: { fontStyle: "bold" } },
        SampleData.createdBy?.fullName ||
          SampleData.createdBy?.username ||
          "",
      ],
    ],
    styles: {
      fontSize: 8,
      textColor: "#292926",
      halign: "left",
      valign: "middle",
      fillColor: false,
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [216, 183, 106],
      textColor: [41, 41, 38],
      fontStyle: "bold",
      lineWidth: 0.1,
    },
    columnStyles: {
      0: { cellWidth: 28 },
      1: { cellWidth: 71 },
      2: { cellWidth: 28 },
      3: { cellWidth: 71 },
    },
  });

  let nextTableY = doc.lastAutoTable.finalY + 10;
  let tableBody = [];
  const orderQty = Math.max(toNumber(SampleData.orderQty), 1);

  if (includeProductDetails) {
    // --- Product Table ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize("12");
    doc.setTextColor("#d8b76a");
    doc.text("Product Details", margin, nextTableY);

  tableBody = (SampleData.productDetails || []).map((item, index) => {
    const consumption =
      SampleData.consumptionTable?.[index] ||
      SampleData.consumptionTable?.find(
        (row) =>
          row.skuCode === item.skuCode &&
          (row.partName || "") === (item.partName || "")
      );
    const perPieceConsumption =
      toNumber(consumption?.finalQty ?? consumption?.calculatedQty) / orderQty;
    const perPieceCost = toNumber(item.rate) / orderQty;
    const unitRate =
      perPieceConsumption > 0 ? perPieceCost / perPieceConsumption : 0;

    return [
      item.skuCode || "N/A",
      item.itemName || "N/A",
      item.partName || "-",
      decimal(item.height),
      decimal(item.width),
      decimal(toNumber(item.qty) / orderQty),
      consumption?.unit || item.consumptionUOM || "-",
      decimal(perPieceConsumption),
      decimal(unitRate),
      decimal(perPieceCost),
    ];
  });

    autoTable(doc, {
    startY: nextTableY + 2,
    head: [
      [
        "SKU Code",
        "Item Name",
        "Part Name",
        "H (In)",
        "W (In)",
        "Qty",
        "Unit Basis",
        "Consumption / 1 Pcs",
        "Rate (Rs)",
        "Cost (Rs)",
      ],
    ],
    body: tableBody,
    theme: "grid",
    styles: {
      fontSize: 6,
      textColor: "#292926",
      fillColor: false,
      halign: "left",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [216, 183, 106],
      textColor: [41, 41, 38],
      halign: "left",
      fontStyle: "bold",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    margin: { left: margin, right: margin },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 27 },
      2: { cellWidth: 22 },
      3: { cellWidth: 13 },
      4: { cellWidth: 13 },
      5: { cellWidth: 12 },
      6: { cellWidth: 17 },
      7: { cellWidth: 25 },
      8: { cellWidth: 18 },
      9: { cellWidth: 18 },
    },
    });

    nextTableY = doc.lastAutoTable.finalY + 10;
  }

  // --- Raw Material Consumption ---
  if (includeRawMaterialConsumption) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize("12");
    doc.setTextColor("#d8b76a");
    doc.text("Raw Material Consumption", margin, nextTableY);

  const rawMatTableBody = (SampleData.consumptionTable || []).map((item, index) => [
    index + 1,
    item.skuCode || "N/A",
    item.itemName || "N/A",
    item.partName || "-",
    item.isOverridden
      ? `${Number(item.finalQty || 0).toFixed(3)} ${item.unit || ""} (Override)`
      : `${Number(item.finalQty || 0).toFixed(3)} ${item.unit || ""}`,
    `${Number(item.purchaseRequirement || 0).toFixed(3)} ${item.purchaseUnit || ""}`,
  ]);

    autoTable(doc, {
    startY: nextTableY + 2,
    head: [["S. No.", "SKU Code", "Item Name", "Part", "Consumption", "Purchase Req."]],
    body: rawMatTableBody,
    theme: "grid",
    styles: {
      fontSize: 8,
      textColor: "#292926",
      fillColor: false,
      halign: "left",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    headStyles: {
      fillColor: [216, 183, 106],
      textColor: [41, 41, 38],
      halign: "left",
      fontStyle: "bold",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
    },
    margin: { left: margin, right: margin },
    });
  }

  const materialCost =
    toNumber(SampleData.materialCost) ||
    tableBody.reduce((sum, row) => sum + toNumber(row[9]), 0);
  const totals = calculateCostingTotals({
    materialCost: materialCost * orderQty,
    orderQty,
    rejection: SampleData.rejection,
    QC: SampleData.QC,
    machineMaintainance: SampleData.machineMaintainance,
    materialHandling: SampleData.materialHandling,
    packaging: SampleData.packaging,
    shipping: SampleData.shipping,
    companyOverHead: SampleData.companyOverHead,
    indirectExpense: SampleData.indirectExpense,
    thread: SampleData.thread,
    printing: SampleData.printing,
    stitching: SampleData.stitching,
    others: SampleData.others,
    B2B: SampleData.B2B,
    D2C: SampleData.D2C,
  });
  const percentageCosts = [
    ["Rejection (%)", SampleData.rejection],
    ["QC (%)", SampleData.QC],
    ["Machine Maintenance (%)", SampleData.machineMaintainance],
    ["Material Handling (%)", SampleData.materialHandling],
    ["Packaging (%)", SampleData.packaging],
    ["Shipping (%)", SampleData.shipping],
    ["Company Overhead (%)", SampleData.companyOverHead],
    ["Indirect Expense (%)", SampleData.indirectExpense],
  ];
  const costBuildUpRows = [
    ["Total Material Cost (Rs)", "-", decimal(materialCost)],
    ...percentageCosts.map(([label, percentage]) => [
      label,
      `${decimal(percentage)}%`,
      decimal(materialCost * (toNumber(percentage) / 100)),
    ]),
    ["Thread (Rs)", "-", decimal(SampleData.thread)],
    ["Print / Emb (Rs)", "-", decimal(SampleData.printing)],
    ["Stitching (Rs)", "-", decimal(SampleData.stitching)],
    ["Others (Rs)", "-", decimal(SampleData.others)],
    ["Subtotal (before Profit)", "-", decimal(totals.subtotalBeforeProfit)],
    [
      "B2B Profit (%)",
      `${decimal(SampleData.B2B)}%`,
      decimal(totals.unitB2BRate - totals.unitRate),
    ],
    ["UNIT B2B RATE (Rs)", "-", decimal(totals.unitB2BRate)],
  ];

  const costStartY = doc.lastAutoTable.finalY + 10;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#d8b76a");
  doc.text("Cost Build-Up", margin, costStartY);
  autoTable(doc, {
    startY: costStartY + 2,
    head: [["Component", "% / Direct Value", "Amount (Rs)"]],
    body: costBuildUpRows,
    theme: "grid",
    styles: {
      fontSize: 7,
      textColor: "#292926",
      lineColor: [0, 0, 0],
      lineWidth: 0.1,
      cellPadding: 1,
    },
    headStyles: {
      fillColor: [216, 183, 106],
      textColor: [41, 41, 38],
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 92, fontStyle: "bold" },
      1: { cellWidth: 48, halign: "right" },
      2: { cellWidth: 58, halign: "right" },
    },
    margin: { left: margin, right: margin },
    didParseCell: (data) => {
      if (
        data.section === "body" &&
        data.row.index === costBuildUpRows.length - 1
      ) {
        data.cell.styles.fillColor = [255, 244, 153];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6);
  doc.setTextColor("#555555");
  doc.text(
    "Note: All overheads are calculated on Total Material Cost. GST is not included in B2B Rate.",
    margin,
    doc.lastAutoTable.finalY + 4
  );

  // --- Everything below remains EXACTLY SAME (second page, images, etc) ---
  doc.addPage();
  addBackground("last");
doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#d8b76a");
  doc.text("Material Images", pageWidth / 2, 10, { align: "center" });

  const imageSize = 55; // square size in mm
  const padding = 15;
  const startX = margin;
  const startY = 15;
  let x = startX;
  y = startY;

  // Utility to add images in "contain" style
  const addContainImage = (doc, img, x, y, boxSize) =>
    new Promise((resolve) => {
      const image = new Image();
      image.onload = () => {
        const ratio = Math.min(boxSize / image.width, boxSize / image.height);
        const displayWidth = image.width * ratio;
        const displayHeight = image.height * ratio;

        const offsetX = x + (boxSize - displayWidth) / 2;
        const offsetY = y + (boxSize - displayHeight) / 2;

        doc.addImage(img, "PNG", offsetX, offsetY, displayWidth, displayHeight);
        resolve();
      };
      image.src = img;
    });

  // --- STEP 1: Render BOM Files ---
  if (SampleData.file && SampleData.file.length > 0) {
    for (const f of SampleData.file) {
      try {
        const img = await fetch(f.fileUrl)
          .then((res) => res.blob())
          .then(
            (blob) =>
              new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.readAsDataURL(blob);
              })
          );

        await addContainImage(doc, img, x, y, imageSize);

        doc.setFontSize(8);
        doc.setTextColor("#000000");
        doc.text(
          `${SampleData.sampleNo}`,
          x + imageSize / 2,
          y + imageSize + 5,
          {
            align: "center",
          }
        );

        // update cursor
        x += imageSize + padding;
        if (x + imageSize > pageWidth - margin) {
          x = startX;
          y += imageSize + 20;
        }

        if (y + imageSize > pageHeight - margin) {
          doc.addPage();
          addBackground("last");
          x = startX;
          y = startY;
        }
      } catch (err) {
        console.error("BOM file load error:", f.fileUrl, err);
      }
    }
  }

  // --- STEP 2: Then render productDetails attachments ---
  const attachmentMap = new Map();
  (SampleData.productDetails || []).forEach((pd) => {
    if (pd.skuCode && pd.attachments && pd.attachments.length > 0) {
      attachmentMap.set(pd.skuCode, pd.attachments);
    }
  });

  // ensure unique items
  const uniqueItems = [];
  const seen = new Set();
  (SampleData.consumptionTable || []).forEach((item) => {
    if (!seen.has(item.skuCode)) {
      seen.add(item.skuCode);
      uniqueItems.push(item);
    }
  });

  for (const item of uniqueItems) {
    const attachments = attachmentMap.get(item.skuCode) || [];
    for (const att of attachments) {
      try {
        const img = await fetch(att.fileUrl)
          .then((res) => res.blob())
          .then(
            (blob) =>
              new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.readAsDataURL(blob);
              })
          );

        await addContainImage(doc, img, x, y, imageSize);

        doc.setFontSize(8);
        doc.setTextColor("#000000");
        doc.text(item.skuCode || "N/A", x + imageSize / 2, y + imageSize + 5, {
          align: "center",
        });

        x += imageSize + padding;
        if (x + imageSize > pageWidth - margin) {
          x = startX;
          y += imageSize + 20;
        }

        if (y + imageSize > pageHeight - margin) {
          doc.addPage();
          addBackground("last");
          x = startX;
          y = startY;
        }
      } catch (err) {
        console.error("Attachment load error:", att.fileUrl, err);
      }
    }
  }

  const pdfBlob = doc.output("blob");
  return URL.createObjectURL(pdfBlob);
};
