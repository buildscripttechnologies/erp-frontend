import PropTypes from "prop-types";
import {
  MATERIAL_PROFILE_OPTIONS,
  TUBING_FOLD_FACTOR,
  TUBING_WEIGHT_FACTOR,
  inferMaterialProfileFromCategory,
} from "../../utils/materialCalculation";

const profileCopy = {
  fabric: ["Fabric / Lining / EVA", "Consumption will be calculated in MTR from cutting size and roll width."],
  zipper: ["ZIP", "ZIP consumption is in MTR; purchase requirement will round up to full rolls."],
  slider: ["Slider", "Consumption is in PCS. Add pack size only when purchasing in packets."],
  tubing: ["Tubing PVC", "Consumption will be calculated in KG using flat width, thickness and fixed factors."],
  niwar: ["Niwar", "Enter roll conversion details when purchase is maintained in KG."],
  cord: ["Cord / Wire", "Enter roll conversion details when purchase is maintained in KG."],
  direct: ["Direct Quantity", "No additional calculation setup is needed for this category."],
};

const NumberField = ({ label, field, value, onChange, placeholder, step = "any", hint }) => (
  <label className="text-xs font-semibold">
    {label}
    <input
      type="number"
      min="0"
      step={step}
      value={value ?? ""}
      placeholder={placeholder}
      onChange={(event) => onChange(field, event.target.value)}
      className="mt-1 w-full rounded border border-primary px-3 py-2"
    />
    {hint && <span className="mt-1 block font-normal text-gray-500">{hint}</span>}
  </label>
);

NumberField.propTypes = {
  label: PropTypes.string.isRequired,
  field: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  onChange: PropTypes.func.isRequired,
  placeholder: PropTypes.string,
  step: PropTypes.string,
  hint: PropTypes.string,
};

const MaterialProfileFields = ({ material, onChange, categoryData }) => {
  const detectedProfile = inferMaterialProfileFromCategory(
    material.itemCategory,
    material.itemName,
    categoryData
  );
  const profile = material.calculationProfile && material.calculationProfile !== "auto"
    ? material.calculationProfile
    : detectedProfile;
  const [title, description] = profileCopy[profile] || profileCopy.direct;
  const categorySelected = Boolean(String(material.itemCategory || "").trim());

  return (
    <div className="col-span-full rounded-lg border border-primary/30 bg-primary/5 p-3">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-secondary">Category-based Calculation</p>
          <p className="mt-1 text-xs text-gray-600">{description}</p>
        </div>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-white">
          {categorySelected ? `Auto: ${title}` : "Select Item Category"}
        </span>
      </div>

      {categorySelected && detectedProfile === "direct" && (
        <label className="mb-3 block max-w-sm text-xs font-semibold">
          Calculation type
          <select
            value={material.calculationProfile && material.calculationProfile !== "auto" ? material.calculationProfile : "direct"}
            onChange={(event) => onChange("calculationProfile", event.target.value)}
            className="mt-1 w-full rounded border border-primary px-3 py-2"
          >
            {MATERIAL_PROFILE_OPTIONS.filter((option) => option.value !== "auto").map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <span className="mt-1 block font-normal text-gray-500">Only change this when the category needs a special formula.</span>
        </label>
      )}

      {categorySelected && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          {profile === "fabric" && <>
            <NumberField label="Roll Width / Panno (Inch)" field="rollWidthInch" value={material.rollWidthInch || material.panno} onChange={onChange} placeholder="Example: 39" />
            <NumberField label="Roll Length (MTR)" field="rollLengthMtr" value={material.rollLengthMtr} onChange={onChange} placeholder="Optional" hint="Reference only" />
          </>}
          {profile === "zipper" &&
            <NumberField label="Meters per Roll" field="rollLengthMtr" value={material.rollLengthMtr} onChange={onChange} placeholder="Example: 100" hint="Purchase rounds up to full roll" />}
          {profile === "slider" &&
            <NumberField label="Pack Size (PCS)" field="packSizePcs" value={material.packSizePcs} onChange={onChange} placeholder="500 / 1000 / custom" step="1" hint="Leave blank when purchased piece-wise" />}
          {profile === "tubing" && <>
            <NumberField label="Flat Width (Inch)" field="rollWidthInch" value={material.rollWidthInch || material.pvcRollSizeInch} onChange={onChange} placeholder="Example: 15" />
            <NumberField label="Thickness (MM)" field="thicknessMm" value={material.thicknessMm || material.pvcRollWidthMm} onChange={onChange} placeholder="Example: 0.5" />
            <NumberField label="Roll Length (MTR)" field="rollLengthMtr" value={material.rollLengthMtr || material.pvcLengthMtr} onChange={onChange} placeholder="Example: 100" hint="Reference only" />
            <NumberField label="Fold Factor" field="foldFactor" value={material.foldFactor ?? TUBING_FOLD_FACTOR} onChange={onChange} placeholder="0.5" />
            <NumberField label="Weight Factor" field="weightFactor" value={material.weightFactor ?? TUBING_WEIGHT_FACTOR} onChange={onChange} placeholder="0.00068" />
          </>}
          {(profile === "niwar" || profile === "cord") && <>
            <NumberField label="Roll Length (MTR)" field="rollLengthMtr" value={material.rollLengthMtr} onChange={onChange} placeholder="Example: 100" />
            <NumberField label="Roll Weight (KG)" field="rollWeightKg" value={material.rollWeightKg} onChange={onChange} placeholder="Example: 0.500" />
            <label className="text-xs font-semibold">Quality<input value={material.quality || ""} onChange={(event) => onChange("quality", event.target.value)} placeholder="Optional quality" className="mt-1 w-full rounded border border-primary px-3 py-2" /></label>
          </>}
        </div>
      )}
    </div>
  );
};

export default MaterialProfileFields;

MaterialProfileFields.propTypes = {
  material: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  categoryData: PropTypes.object,
};
