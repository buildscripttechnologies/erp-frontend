const toNumber = (value) => Number(value) || 0;

export const COSTING_DEFAULTS = {
  B2B: 30,
  D2C: 0,
  rejection: 1,
  QC: 1,
  machineMaintainance: 1,
  materialHandling: 1,
  packaging: 1,
  shipping: 1,
  companyOverHead: 6,
  indirectExpense: 1,
};

export const calculateCostingTotals = ({
  materialCost = 0,
  orderQty = 1,
  rejection = 0,
  QC = 0,
  machineMaintainance = 0,
  materialHandling = 0,
  packaging = 0,
  shipping = 0,
  companyOverHead = 0,
  indirectExpense = 0,
  thread = 0,
  stitching = 0,
  printing = 0,
  others = 0,
  B2B = 0,
  D2C = 0,
}) => {
  const safeOrderQty = Math.max(toNumber(orderQty), 1);
  const totalMaterialCost = toNumber(materialCost);
  const unitMaterialCost = totalMaterialCost / safeOrderQty;
  const overheadPercent = [
    rejection,
    QC,
    machineMaintainance,
    materialHandling,
    packaging,
    shipping,
    companyOverHead,
    indirectExpense,
  ].reduce((sum, value) => sum + toNumber(value), 0);

  // Per the approved costing sheet, overheads apply only to material cost.
  const unitOverheadAmount = unitMaterialCost * (overheadPercent / 100);
  const unitFixedCost =
    toNumber(thread) +
    toNumber(stitching) +
    toNumber(printing) +
    toNumber(others);
  const unitRate = unitMaterialCost + unitOverheadAmount + unitFixedCost;
  const unitB2BRate = unitRate * (1 + toNumber(B2B) / 100);
  const unitD2CRate = unitRate * (1 + toNumber(D2C) / 100);

  return {
    materialCost: unitMaterialCost,
    overheadPercent,
    overheadAmount: unitOverheadAmount,
    subtotalBeforeProfit: unitRate,
    unitRate,
    unitB2BRate,
    unitD2CRate,
    totalRate: unitRate * safeOrderQty,
    totalB2BRate: unitB2BRate * safeOrderQty,
    totalD2CRate: unitD2CRate * safeOrderQty,
  };
};

export const formatCost = (value) => toNumber(value).toFixed(3);
