import PropTypes from "prop-types";
import { calculateMaterialConsumption, formatThreeDecimals } from "../../utils/materialCalculation";

export default function MaterialConsumptionOverride({ material, categoryData, onChange }) {
  if (!material?.itemId) return null;
  const result = calculateMaterialConsumption(material, categoryData);

  return (
    <div className="mt-3 rounded-xl border border-primary/35 bg-primary/5 p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <div><p className="text-[11px] font-semibold uppercase text-gray-500">Profile</p><p className="font-bold capitalize">{result.profile}</p></div>
        <div><p className="text-[11px] font-semibold uppercase text-gray-500">Calculated</p><p className="font-bold">{formatThreeDecimals(result.calculatedQty)} {result.unit}</p></div>
        <div><p className="text-[11px] font-semibold uppercase text-gray-500">Final Consumption</p><p className="font-bold text-primary">{formatThreeDecimals(result.finalQty)} {result.unit}</p></div>
        <div><p className="text-[11px] font-semibold uppercase text-gray-500">Purchase Requirement</p><p className="font-bold">{formatThreeDecimals(result.purchaseRequirement)} {result.purchaseUnit}</p></div>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-xs font-semibold">Authorized Override<input type="number" min="0" step="0.001" value={material.consumptionOverride ?? ""} onChange={(event) => onChange("consumptionOverride", event.target.value)} placeholder="Leave blank for automatic" className="mt-1 w-full rounded border border-primary px-3 py-2" /></label>
        <label className="text-xs font-semibold">Override Reason<input value={material.consumptionOverrideReason || ""} onChange={(event) => onChange("consumptionOverrideReason", event.target.value)} disabled={material.consumptionOverride === "" || material.consumptionOverride === null || material.consumptionOverride === undefined} placeholder="Required when overriding" className="mt-1 w-full rounded border border-primary px-3 py-2 disabled:bg-gray-100" /></label>
      </div>
      {result.isOverridden && !result.overrideReason.trim() && <p className="mt-2 text-xs font-semibold text-red-600">Override reason is required for audit.</p>}
    </div>
  );
}

MaterialConsumptionOverride.propTypes = {
  material: PropTypes.object.isRequired,
  categoryData: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
};
