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

export const SLIDER_CONVERSION_PRESETS = [
  { value: "metal", label: "Metal Slider — PCS to PCS", packSizePcs: 0, quality: "Metal", purchaseUOMName: "PCS", stockUOMName: "PCS" },
  { value: "plastic-1000", label: "Plastic Slider — 1 PKT = 1000 PCS", packSizePcs: 1000, quality: "Plastic", purchaseUOMName: "PKT", stockUOMName: "PCS" },
];

export const CORD_CONVERSION_PRESETS = [
  { value: "plastic-7", label: "Code Wire Plastic 7 mm — 1 KG = 95 MTR", rollLengthMtr: 95, rollWeightKg: 1, quality: "Plastic 7 mm", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "plastic-8", label: "Code Wire Plastic 8 mm — 1 KG = 90 MTR", rollLengthMtr: 90, rollWeightKg: 1, quality: "Plastic 8 mm", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "plastic-9", label: "Code Wire Plastic 9 mm — 1 KG = 85 MTR", rollLengthMtr: 85, rollWeightKg: 1, quality: "Plastic 9 mm", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "cotton-rope-7", label: "Cotton Rope 7 mm — 1 KG = 39 MTR", rollLengthMtr: 39, rollWeightKg: 1, quality: "Cotton Rope 7 mm", purchaseUOMName: "KGS", stockUOMName: "METER" },
];

export const NIWAR_CONVERSION_PRESETS = [
  { value: "polyester-25-300", label: "Polyester 25 mm — 0.300 KG = 100 MTR", rollLengthMtr: 100, rollWeightKg: 0.3, quality: "Polyester 25 mm / 0.300 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "polyester-25-400", label: "Polyester 25 mm — 0.400 KG = 100 MTR", rollLengthMtr: 100, rollWeightKg: 0.4, quality: "Polyester 25 mm / 0.400 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "polyester-25-500", label: "Polyester 25 mm — 0.500 KG = 100 MTR", rollLengthMtr: 100, rollWeightKg: 0.5, quality: "Polyester 25 mm / 0.500 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "polyester-32-550", label: "Polyester 32 mm — 0.550 KG = 50 MTR", rollLengthMtr: 50, rollWeightKg: 0.55, quality: "Polyester 32 mm / 0.550 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "basket-38-750", label: "Basket 38 mm — 0.750 KG = 50 MTR", rollLengthMtr: 50, rollWeightKg: 0.75, quality: "Basket 38 mm / 0.750 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "tiger-38-800", label: "Tiger 38 mm — 0.800 KG = 45 MTR", rollLengthMtr: 45, rollWeightKg: 0.8, quality: "Tiger 38 mm / 0.800 KG", purchaseUOMName: "KGS", stockUOMName: "METER" },
  { value: "king-38-3line", label: "King 38 mm 3 Line — MTR @ ₹10", rollLengthMtr: 1, rollWeightKg: 0, quality: "King 38 mm 3 Line", rate: 10, purchaseUOMName: "METER", stockUOMName: "METER" },
  { value: "cotton-webbing-38", label: "Cotton Webbing 38 mm — 1 KG = 42 MTR", rollLengthMtr: 42, rollWeightKg: 1, quality: "Cotton Webbing 38 mm", purchaseUOMName: "KGS", stockUOMName: "METER" },
];

export const inferMaterialProfileFromCategory = (categoryValue, itemName = "", categoryData = {}) => {
  const category = normalized(categoryValue);
  const name = normalized(itemName);
  const combined = `${category} ${name}`;
  const matches = (values = []) => values.map(normalized).includes(category);

  if (category === "pvc" || combined.includes("tubing") || combined.includes("tube pvc")) return "tubing";
  if (combined.includes("niwar") || combined.includes("nivar") || combined.includes("webbing")) return "niwar";
  if (combined.includes("cord") || combined.includes("vayer") || combined.includes("wire") || combined.includes("rope")) return "cord";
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
    const requiredMeters = profile === "cord" ? (width / INCHES_PER_METER) * qty : width * qty;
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
  } else if (profile === "slider" && packSizePcs > 0 && ["packet", "pkt"].some((name) => normalized(purchaseUnit).includes(name))) {
    purchaseRequirement = Math.ceil(finalQty / packSizePcs);
    purchaseUnit = "PKT";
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
  if (field === "width" && profile === "cord") return "Required Length (Inch)";
  if (field === "width" && profile === "niwar") return "Required Length (MTR)";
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
