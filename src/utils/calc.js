// import { fabric, plastic, slider, zipper } from "../data/dropdownData";

import { calculateMaterialRate } from "./materialCalculation";

// utils/calc.js
export const calculateRate = (comp, qtyOverride = null, categoryData) => {
  const calculated = calculateMaterialRate(
    { ...comp, qty: qtyOverride ?? comp.qty },
    categoryData
  );
  if (calculated !== null) return Number(calculated.toFixed(3));

  const { fabric, slider, plastic, zipper } = categoryData;

  const category = (comp.category || "").toLowerCase();
  const qty = qtyOverride ?? (Number(comp.qty) || 0);
  console.log("qty", qty);

  // Fabric: uses height × width × qty × sqInchRate
  if (fabric.includes(category)) {
    const height = Number(comp.height) || 0;
    const width = Number(comp.width) || 0;
    const sqInchRate = Number(comp.sqInchRate) || 0;

    return height && width && qty && sqInchRate
      ? Number((height * width * qty * sqInchRate).toFixed(3))
      : null;
  }

  // Accessories: rate per piece = itemRate / baseQty
  if (slider.includes(category)) {
    const baseQty = Number(comp.baseQty) || 0;
    const baseRate = Number(comp.itemRate) || 0;

    if (baseQty && baseRate && qty) {
      const perPieceRate = baseRate / baseQty;
      return Number((perPieceRate * qty).toFixed(3));
    }
    return null;
  }

  // Plastic / Non-woven: calculate per gram
  if (plastic.includes(category)) {
    const grams = comp.grams || 0;
    const baseQtyKg = Number(comp.baseQty) || 1; // baseQty is in KG
    const baseQtyGrams = baseQtyKg * 1000;
    if (!grams || !baseQtyGrams || !comp.itemRate) return null;

    // Rate = proportion of grams relative to baseQty in grams × itemRate
    return Number(((grams / baseQtyGrams) * comp.itemRate).toFixed(3));
  }

  if (zipper.includes(category)) {
    // const qty = Number(comp.qty) || 1;
    const inches = Number(comp.width) || 0; // qty here is already in inches
    const baseQtyMeter = Number(comp.baseQty) || 1; // baseQty in meters
    const baseQtyInches = baseQtyMeter * 39; // approved business conversion

    // console.log(
    //   "q",
    //   qty,
    //   "w",
    //   inches,
    //   "base qty",
    //   baseQtyMeter,
    //   "base inch",
    //   baseQtyInches
    // );

    if (!inches || !baseQtyInches || !comp.itemRate) return null;

    const perInchRate = comp.itemRate / baseQtyInches;
    const inchesRate = Number((perInchRate * inches).toFixed(3));

    console.log("pwe rate", perInchRate, " inches rate", inchesRate);

    return Number((inchesRate * qty).toFixed(3));
  }

  // fallback
  return comp.rate ? Number(Number(comp.rate).toFixed(3)) : null;
};
