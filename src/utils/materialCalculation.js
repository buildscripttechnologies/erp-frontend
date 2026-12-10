export const INCHES_PER_METER = 39;
export const TUBING_FOLD_FACTOR = 0.5;
export const TUBING_WEIGHT_FACTOR = 0.00068;

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const normalized = (value) => String(value || "").trim().toLowerCase();

export const MATERIAL_PROFILE_OPTIONS = [
  { value: "auto", label: "Automatic" },
  { value: "fabric", label: "Fabric / Lining / EVA" },
  { value: "zipper", label: "ZIP" },
  { value: "slider", label: "Slider" },
  { value: "tubing", label: "Tubing PVC" },
  { value: "niwar", label: "Niwar" },
  { value: "cord", label: "Cord Wire" },
  { value: "direct", label: "Direct Quantity" },
];

export const inferMaterialProfileFromCategory = (categoryValue, itemName = "", categoryData = {}) => {
  const category = normalized(categoryValue);
  const name = normalized(itemName);
  const combined = `${category} ${name}`;
  const matches = (values = []) => values.map(normalized).includes(category);

  if (category === "pvc" || combined.includes("tubing") || combined.includes("tube pvc")) return "tubing";
  if (combined.includes("niwar")) return "niwar";
  if (combined.includes("cord") || combined.includes("vayer") || combined.includes("wire")) return "cord";
  if (matches(categoryData.zipper) || combined.includes("zipper") || /\bzip\b/.test(combined)) return "zipper";
  if (matches(categoryData.slider) || combined.includes("slider")) return "slider";
  if (
    matches(categoryData.fabric) ||
    ["fabric", "lining", "eva", "canvas", "cotton", "foam"].some((word) => combined.includes(word))
  ) return "fabric";
  return "direct";
};

export const resolveMaterialProfile = (material = {}, categoryData = {}) => {
  if (material.calculationProfile && material.calculationProfile !== "auto") {
    return material.calculationProfile;
  }

  return inferMaterialProfileFromCategory(
    material.category || material.itemCategory,
    material.itemName,
    categoryData
  );
};

export const calculateMaterialConsumption = (material = {}, categoryData = {}) => {
  const profile = resolveMaterialProfile(material, categoryData);
  const qty = number(material.qty);
  const width = number(material.width);
  const height = number(material.height);
  const rollWidthInch = number(material.rollWidthInch || material.panno || material.pvcRollSizeInch);
  const rollLengthMtr = number(material.rollLengthMtr || material.pvcLengthMtr || material.baseQty);
  const thicknessMm = number(material.thicknessMm || material.pvcRollWidthMm);
  const rollWeightKg = number(material.rollWeightKg);
  const packSizePcs = number(material.packSizePcs || material.baseQty);
  const foldFactor = number(material.foldFactor) || TUBING_FOLD_FACTOR;
  const weightFactor = number(material.weightFactor) || TUBING_WEIGHT_FACTOR;

  let calculatedQty = qty;
  let unit = material.consumptionUOM || "PCS";

  if (profile === "fabric") {
    calculatedQty = rollWidthInch > 0
      ? (width * height * qty) / (rollWidthInch * INCHES_PER_METER)
      : 0;
    unit = "MTR";
  } else if (profile === "zipper") {
    calculatedQty = (width / INCHES_PER_METER) * qty;
    unit = "MTR";
  } else if (profile === "slider") {
    calculatedQty = qty;
    unit = "PCS";
  } else if (profile === "tubing") {
    calculatedQty =
      (width / INCHES_PER_METER) *
      rollWidthInch *
      foldFactor *
      thicknessMm *
      weightFactor *
      qty;
    unit = "KG";
  } else if (profile === "niwar" || profile === "cord") {
    const requiredMeters = width * qty;
    if (normalized(material.purchaseUOMName).includes("kg") && rollLengthMtr > 0) {
      calculatedQty = (requiredMeters / rollLengthMtr) * rollWeightKg;
      unit = "KG";
    } else {
      calculatedQty = requiredMeters;
      unit = "MTR";
    }
  }

  const overrideValue = Number(material.consumptionOverride);
  const isOverridden = material.consumptionOverride !== "" &&
    material.consumptionOverride !== null &&
    material.consumptionOverride !== undefined &&
    Number.isFinite(overrideValue) && overrideValue >= 0;
  const finalQty = isOverridden ? overrideValue : calculatedQty;

  let purchaseRequirement = finalQty;
  let purchaseUnit = material.purchaseUOMName || unit;
  if (profile === "zipper" && rollLengthMtr > 0) {
    purchaseRequirement = Math.ceil(finalQty / rollLengthMtr);
    purchaseUnit = "ROLL";
  } else if (profile === "slider" && packSizePcs > 0 && normalized(purchaseUnit).includes("packet")) {
    purchaseRequirement = Math.ceil(finalQty / packSizePcs);
    purchaseUnit = "PACKET";
  }

  return {
    profile,
    calculatedQty,
    finalQty,
    unit,
    purchaseRequirement,
    purchaseUnit,
    isOverridden,
    overrideReason: material.consumptionOverrideReason || "",
  };
};

export const calculateMaterialRate = (material = {}, categoryData = {}) => {
  const result = calculateMaterialConsumption(material, categoryData);
  if (result.profile === "direct") return null;
  const purchaseRate = number(material.itemRate);
  const baseQty = number(material.baseQty) || 1;

  if (!purchaseRate || !result.finalQty) return null;
  if (result.profile === "zipper") {
    const metersPerRoll = number(material.rollLengthMtr || material.baseQty) || 1;
    return (result.finalQty / metersPerRoll) * purchaseRate;
  }
  if (result.profile === "slider") {
    const piecesPerPurchaseUnit = number(material.packSizePcs || material.baseQty) || 1;
    return (result.finalQty / piecesPerPurchaseUnit) * purchaseRate;
  }
  return (result.finalQty / baseQty) * purchaseRate;
};

export const formatThreeDecimals = (value) => number(value).toFixed(3);

export const hasInvalidConsumptionOverride = (materials = []) =>
  materials.some((material) => {
    const hasOverride = material.consumptionOverride !== "" &&
      material.consumptionOverride !== null &&
      material.consumptionOverride !== undefined;
    return hasOverride && !String(material.consumptionOverrideReason || "").trim();
  });

export const getMaterialDimensionLabel = (material, field, categoryData) => {
  const profile = resolveMaterialProfile(material, categoryData);
  if (field === "width" && (profile === "niwar" || profile === "cord")) return "Required Length (MTR)";
  if (field === "width" && profile === "zipper") return "ZIP Length (Inch)";
  if (field === "width" && profile === "tubing") return "Cutting Size (Inch)";
  return `${field} (Inch)`;
};

export const getMaterialCalculationFields = (material = {}) => ({
  calculationProfile: material.calculationProfile || "auto",
  rollWidthInch: material.rollWidthInch || material.panno || material.pvcRollSizeInch || 0,
  rollLengthMtr: material.rollLengthMtr || material.pvcLengthMtr || material.baseQty || 0,
  thicknessMm: material.thicknessMm || material.pvcRollWidthMm || 0,
  foldFactor: material.foldFactor ?? TUBING_FOLD_FACTOR,
  weightFactor: material.weightFactor ?? TUBING_WEIGHT_FACTOR,
  rollWeightKg: material.rollWeightKg || 0,
  quality: material.quality || "",
  packSizePcs: material.packSizePcs || material.pkgQty || 0,
  consumptionUOM: material.consumptionUOM || "",
  purchaseUOMName:
    material.purchaseUOMName || material.purchaseUOM?.unitName || material.purchaseUOM || "",
});
