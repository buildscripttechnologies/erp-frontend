import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axios from "../../utils/axios";
import Select from "react-select";
import { BeatLoader } from "react-spinners";
import {
  cuttingType,
  jobWorkType,
  useCategoryArrays,
} from "../../data/dropdownData";

const UpdateMI = ({ MIData, onClose, onUpdated }) => {
  const { fabric, slider, plastic, zipper } = useCategoryArrays();

  const [selectedItem, setSelectedItem] = useState({
    value: MIData.bom._id,
    label: `${MIData.bom.bomNo} - ${MIData.bom.productName} `,
    b: MIData.bom,
  });

  const [loading, setLoading] = useState(false);

  const [boms, setBoms] = useState([]);
  const [users, setUsers] = useState([]);
  const [itemDetails, setItemDetails] = useState(
    MIData?.itemDetails?.map((item) => ({
      ...item,
      skuCode: item.itemId?.skuCode || "",
      itemName: item.itemId?.itemName || "",
      description: item.itemId?.description || "",
      location: item.itemId?.location || "",
    })) || []
  );

  const [consumptionTable, setConsumptionTable] = useState(
    MIData.consumptionTable
  );
  const [checkedSkus, setCheckedSkus] = useState([]);

  const [editIndex, setEditIndex] = useState(null);
  // multiple items state
  const [poItems, setPoItems] = useState([]);
  const [vendors, setVendors] = useState([]);

  const normalizeStockQty = (value) => Math.max(0, Number(value) || 0);

  const fetchStockBySkuCodes = async (skuCodes = []) => {
    const uniqueSkuCodes = [...new Set(skuCodes.filter(Boolean))];
    if (!uniqueSkuCodes.length) return {};

    try {
      const stockRes = await axios.post("/stocks/stock-by-sku", {
        skuCodes: uniqueSkuCodes,
      });
      return stockRes.data?.data || {};
    } catch {
      toast.error("Failed to fetch current stock");
      return {};
    }
  };

  useEffect(() => {
    axios
      .get("/settings/vendor")
      .then((res) => setVendors(res.data?.vendors || []));
  }, []);

  // ---- Your existing total amount

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [bomRes, userRes] = await Promise.all([
          axios.get("/boms/get-all"),
          axios.get("/users/all-users"),
        ]);
        setBoms(bomRes.data.data || []);
        setUsers(userRes.data.users || []);
      } catch {
        toast.error("Failed to fetch vendors or items");
      }
    };
    fetchDropdowns();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const prepareConsumptionTable = async () => {
      if (MIData?.consumptionTable?.length) {
        const preChecked = MIData.consumptionTable
          .filter((c) => c.isChecked)
          .map((c) => c.skuCode);

        const stockMap = await fetchStockBySkuCodes(
          MIData.consumptionTable.map((c) => c.skuCode)
        );

        if (!isMounted) return;

        setCheckedSkus(preChecked);
        const cleaned = MIData.consumptionTable.map((c) => {
          // Assume extra is whatever was added before
          const baseQty =
            c.qty != "N/A" && c.extra
              ? (parseValue(c.qty) - Number(c.extra || 0)).toFixed(3)
              : c.qty;
          const baseWeight =
            c.weight != "N/A" && c.extra
              ? (parseValue(c.weight) - Number(c.extra || 0)).toFixed(3)
              : c.weight;

          return {
            ...c,
            qty: baseQty, // ✅ remove extra from qty
            weight: baseWeight, // ✅ remove extra from weight
            extra: c.extra || 0, // ✅ reset extra so it won’t accumulate
            stockQty: normalizeStockQty(stockMap[c.skuCode] ?? c.stockQty ?? 0),
            currentStockQty: normalizeStockQty(
              stockMap[c.skuCode] ?? c.stockQty ?? 0
            ),
            originalQty: baseQty,
            originalWeight: baseWeight,
            wasChecked: !!c.isChecked,
          };
        });
        setConsumptionTable(cleaned);
      }
    };

    prepareConsumptionTable();

    return () => {
      isMounted = false;
    };
  }, [MIData]);

  //   console.log("selected item", selectedItem);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const mainStatus = itemDetails.every(
        (it) => it.currentStatus != "Pending"
      )
        ? MIData.status
        : "Pending";

      // Merge extra into qty/weight
      const updatedConsumption = consumptionTable.map((row) => {
        const {
          currentStockQty,
          originalQty,
          originalWeight,
          wasChecked,
          stockByWarehouse,
          ...cleanRow
        } = row;
        let newRow = { ...cleanRow };
        if (newRow.extra && newRow.extra > 0) {
          if (newRow.qty && newRow.qty !== "N/A") {
            newRow.qty = parseFloat(newRow.qty) + newRow.extra;
          } else if (newRow.weight && newRow.weight !== "N/A") {
            newRow.weight = parseFloat(newRow.weight) + newRow.extra;
          }
        }
        return newRow;
      });
      const issuedCount = updatedConsumption.filter((row) => row.isChecked)
        .length;
      const issueStatus =
        issuedCount === 0
          ? "Pending"
          : issuedCount === updatedConsumption.length
          ? "Completed"
          : "In Progress";

      const payload = {
        bom: selectedItem.b._id,
        bomNo: selectedItem.b.bomNo,
        productName: selectedItem.b.productName,
        itemDetails: itemDetails.map((item) => {
          const isSelected = checkedSkus.includes(item.skuCode);
          const isPending = item.currentStatus === "Pending";

          // Determine new currentStatus
          let newStatus = item.currentStatus;
          if (isPending && item.cuttingType && isSelected) {
            const isAccessory = item.cuttingType === "Accessories";
            newStatus =
              item.jobWorkType === "Inside Company"
                ? "Yet to Start"
                : "In Progress";
          } else if (!isSelected) {
            newStatus = "Pending";
          }

          // Determine new stages
          let newStages = item.stages ? [...item.stages] : [];

          console.log("new stages", newStages);

          if (isPending && item.cuttingType && isSelected) {
            // 🔹 Ensure Material Issue stage is Completed
            const materialStageIndex = newStages.findIndex(
              (s) => s.stage === "Material Issue"
            );
            if (materialStageIndex >= 0) {
              newStages[materialStageIndex].status = "Completed";
            } else {
              newStages.unshift({
                stage: "Material Issue",
                status: "Completed",
              });
            }

            // Add Cutting stage based on jobWorkType
            const cuttingStatus =
              item.jobWorkType === "Inside Company"
                ? "Yet to Start"
                : "In Progress";
            const cuttingStageIndex = newStages.findIndex(
              (s) => s.stage == "Cutting"
            );
            console.log(
              "cutting stage index",
              cuttingStageIndex,
              item.itemName
            );

            if (!isAccessory && cuttingStageIndex == "-1") {
              newStages.push({ stage: "Cutting", status: cuttingStatus });
            }
            if (isAccessory && cuttingStageIndex >= 0) {
              newStages.splice(cuttingStageIndex, 1);
            }
          } else {
            // If item not selected, ensure Material Issue exists with Pending
            const materialStageIndex = newStages.findIndex(
              (s) => s.stage === "Material Issue"
            );
            if (materialStageIndex >= 0) {
              newStages[materialStageIndex].status = "Pending";
            } else {
              newStages.unshift({ stage: "Material Issue", status: "Pending" });
            }
          }

          return {
            ...item,
            currentStatus:
              isPending &&
              item.cuttingType === "Accessories" &&
              isSelected
                ? "Completed"
                : newStatus,
            isPrint:
              item.cuttingType === "Accessories" ? false : item.isPrint,
            isPasting:
              item.cuttingType === "Accessories" ? false : item.isPasting,
            cuttingType: isSelected ? item.cuttingType : "",
            jobWorkType: isSelected ? item.jobWorkType : "",
            vendor: isSelected ? item.vendor : "",
            stages: newStages,
          };
        }),
        consumptionTable: updatedConsumption, // assuming you have it prepared
        status: issueStatus,
      };

      console.log("payload", payload);

      const res = await axios.patch(`/mi/update/${MIData._id}`, payload);
      if (res.data.status === 403) {
        toast.error(res.data.message);
        return;
      }
      toast.success("Material Issue Updated Successfully");
      onClose();
      onUpdated();
    } catch (err) {
      toast.error(err.response?.data?.message || "Material Issue failed");
    } finally {
      setLoading(false);
    }
  };

  let bomOptions = boms.map((b) => ({
    value: b._id,
    label: `${b.bomNo} - ${b.productName} `,
    b: b,
  }));

  const filteredDetails = checkedSkus.flatMap((sku) =>
    itemDetails.filter((pd) => pd.skuCode === sku)
  );

  const parseValue = (val) => {
    if (val == null || val === "N/A") return 0;
    if (typeof val === "number") return val; // ✅ already numeric
    if (typeof val === "string") {
      const num = parseFloat(val.replace(/[^0-9.]/g, ""));
      return isNaN(num) ? 0 : parseFloat(num.toFixed(3));
    }
    return 0;
  };

  const getRowIssueQty = (row) => {
    const weightVal = parseValue(row.weight);
    const qtyVal = parseValue(row.qty);
    return weightVal || qtyVal;
  };

  const getOriginalIssueQty = (row) => {
    const weightVal = parseValue(row.originalWeight);
    const qtyVal = parseValue(row.originalQty);
    return weightVal || qtyVal;
  };

  const getAvailableForIssue = (row) => {
    return (
      Number(row.currentStockQty ?? row.stockQty ?? 0) +
      (row.wasChecked ? getOriginalIssueQty(row) : 0)
    );
  };

  const getDisplayStockQty = (row) => {
    const currentStockQty = Number(row.currentStockQty ?? row.stockQty ?? 0);
    const originalIssueQty = row.wasChecked ? getOriginalIssueQty(row) : 0;
    const newIssueQty = row.isChecked ? getRowIssueQty(row) : 0;

    return Math.max(0, currentStockQty + originalIssueQty - newIssueQty);
  };

  return (
    <div className="fixed inset-0 backdrop-blur-sm flex items-center justify-center z-50">
      <div
        className={`bg-white w-[92vw]  ${
          itemDetails ? "max-w-6xl" : "max-w-2xl"
        } rounded-lg p-6 border border-primary overflow-y-auto max-h-[90vh] `}
      >
        <h2 className="text-xl font-bold mb-4 text-primary">Issue Material</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Item & Vendor Select */}
          <div className="flex flex-wrap gap-5">
            <div className="w-full ">
              <label className="block text-sm font-semibold text-[#292926] mb-1">
                Select BOM
              </label>
              <Select
                options={bomOptions}
                value={selectedItem}
                onChange={async (item) => {
                  setSelectedItem(item);
                  const actualItem = item.b;
                  const enhancedItems = (actualItem.productDetails || []).map(
                    (c) => ({
                      ...c,
                      currentStatus: "Pending",
                    })
                  );

                  setItemDetails(enhancedItems);
                  setCheckedSkus([]);

                  const stockMap = await fetchStockBySkuCodes(
                    (actualItem.consumptionTable || []).map((c) => c.skuCode)
                  );

                  // build enhanced consumption table
                  const enhanced = (actualItem.consumptionTable || []).map(
                    (c) => {
                      const match = (actualItem.productDetails || []).find(
                        (d) => d.skuCode === c.skuCode
                      );
                      return {
                        ...c,
                        type: match?.type || null,
                        stockQty: normalizeStockQty(
                          stockMap[c.skuCode] ?? match?.stockQty ?? 0
                        ),
                        currentStockQty: normalizeStockQty(
                          stockMap[c.skuCode] ?? match?.stockQty ?? 0
                        ),
                        originalQty: c.qty,
                        originalWeight: c.weight,
                        wasChecked: false,
                        isChecked: false,
                      };
                    }
                  );
                  setConsumptionTable(enhanced);
                }}
                placeholder="Item Name or SKU"
                isSearchable
                styles={{
                  control: (base, state) => ({
                    ...base,
                    borderColor: "var(--color-primary)",
                    boxShadow: state.isFocused
                      ? "0 0 0 1px var(--color-primary)"
                      : "none",
                    "&:hover": { borderColor: "var(--color-primary)" },
                  }),
                }}
              />
            </div>
          </div>

          {/* Consumption Table */}
          {consumptionTable && (
            <div className="bg-white border border-primary rounded shadow pt-3  px-4  mb-4 text-[11px] text-[#292926]  overflow-x-auto">
              <h3 className="font-bold text-primary text-[14px] underline underline-offset-4 mb-2">
                Raw Material Consumption
              </h3>
              <table className="w-full mb-4 text-[11px] border text-left whitespace-nowrap">
                <thead className="bg-primary/70">
                  <tr>
                    <th className="px-2 py-1 border-r border-primary">
                      <input
                        type="checkbox"
                        className="accent-black"
                        checked={consumptionTable.every(
                          (item) => item.isChecked
                        )}
                        onChange={(e) => {
                          if (e.target.checked) {
                            // Try to select all (only if stock is enough)
                            const updated = consumptionTable.map((row) => {
                              const deduction = getRowIssueQty(row);

                              if (getAvailableForIssue(row) < deduction) {
                                toast.error(
                                  `Insufficient StockQty for ${row.skuCode}!`
                                );
                                return row; // keep unchecked
                              }

                              return {
                                ...row,
                                isChecked: true,
                              };
                            });

                            setConsumptionTable(updated);
                            setCheckedSkus(
                              updated
                                .filter((r) => r.isChecked)
                                .map((r) => r.skuCode)
                            );
                          } else {
                            // Uncheck all → restore stock
                            const updated = consumptionTable.map((row) => {
                              return {
                                ...row,
                                isChecked: false,
                              };
                            });

                            setConsumptionTable(updated);
                            setCheckedSkus([]);
                          }
                        }}
                      />
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      S. No.
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Sku Code
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Item Name
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Category
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Weight
                    </th>
                    <th className="px-2 py-1 border-r border-primary">Qty</th>
                    <th className="px-2 py-1 border-r border-primary">
                      Stock Qty
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Issue Extra Q/W
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {consumptionTable?.length > 0 ? (
                    consumptionTable.map((item, idx) => (
                      <tr key={idx} className="border-b border-primary">
                        <td className="px-2 py-1 border-r border-primary">
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            onChange={(e) => {
                              const updated = [...consumptionTable];
                              const currentRow = updated[idx];

                              const deduction = getRowIssueQty(currentRow);

                              if (e.target.checked) {
                                if (getAvailableForIssue(currentRow) < deduction) {
                                  toast.error("Insufficient StockQty!");
                                  return;
                                }
                                currentRow.isChecked = true;
                                setCheckedSkus((prev) => [
                                  ...prev,
                                  currentRow.skuCode,
                                ]);
                              } else {
                                currentRow.isChecked = false;
                                setCheckedSkus((prev) =>
                                  prev.filter(
                                    (sku) => sku !== currentRow.skuCode
                                  )
                                );
                              }

                              updated[idx] = currentRow;
                              setConsumptionTable(updated);
                            }}
                            className="accent-primary"
                          />
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.skuCode || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.itemName || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.category || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.weight !== "N/A" ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.001"
                                value={
                                  item.weight?.replace(/[^0-9.]/g, "") || ""
                                }
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (/^\d*\.?\d*$/.test(val)) {
                                    const numericVal = parseFloat(val) || 0;

                                    const updated = [...consumptionTable];
                                    updated[idx].weight = `${numericVal} kg`;
                                    setConsumptionTable(updated);
                                  }
                                }}
                                className="w-16 border border-gray-400 rounded px-1 py-0.5 text-right"
                              />
                              <span className="text-xs text-gray-600">kg</span>
                            </div>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.qty !== "N/A" ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.001"
                                value={item.qty?.replace(/[^0-9.]/g, "") || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (/^\d*\.?\d*$/.test(val)) {
                                    const numericVal = parseFloat(val) || 0;
                                    const updated = [...consumptionTable];

                                    const unit =
                                      item.category &&
                                      [...fabric, ...zipper].includes(
                                        item.category.toLowerCase()
                                      )
                                        ? "m"
                                        : "";
                                    updated[idx].qty = `${numericVal}${
                                      unit ? " " + unit : ""
                                    }`;
                                    setConsumptionTable(updated);
                                  }
                                }}
                                className="w-16 border border-gray-400 rounded px-1 py-0.5 text-right"
                              />
                              <span className="text-xs text-gray-600">
                                {item.category &&
                                [...fabric, ...zipper].includes(
                                  item.category.toLowerCase()
                                )
                                  ? "m"
                                  : ""}
                              </span>
                            </div>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          <span
                            className={`px-2 py-0.5 rounded text-xs font-semibold ${(() => {
                              const issueQty = getRowIssueQty(item);

                              return issueQty &&
                                getAvailableForIssue(item) < issueQty
                                ? "bg-red-200 "
                                : "bg-green-100 ";
                            })()}`}
                          >
                            {getDisplayStockQty(item).toFixed(3)}
                          </span>
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          <input
                            type="number"
                            step="0.001"
                            min="0"
                            value={item.extra || 0}
                            onChange={(e) => {
                              const updated = [...consumptionTable];
                              const row = updated[idx];
                              const newExtra = parseFloat(e.target.value) || 0;

                              // Always calculate numeric qty/weight only (remove any units)
                              const numericQty = parseValue(row.originalQty);
                              const numericWeight = parseValue(
                                row.originalWeight
                              );

                              if (numericQty > 0) {
                                row.qty = (numericQty - newExtra).toFixed(3); // ✅ no unit here
                                row.weight = "N/A";
                              } else if (numericWeight > 0) {
                                row.weight = (numericWeight - newExtra).toFixed(
                                  3
                                ); // ✅ no unit here
                                row.qty = "N/A";
                              }

                              row.extra = newExtra;
                              setConsumptionTable(updated);
                            }}
                            className="w-20 border border-gray-300 rounded px-1"
                          />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-2 py-1 text-center" colSpan={8}>
                        No product details available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Item details */}
          {checkedSkus.length > 0 && (
            <div className="bg-white border border-primary rounded shadow pt-3 pb-4 px-4  mb-2 text-[11px] text-[#292926]  overflow-x-auto">
              {/* Product Details Table */}
              <h3 className="font-bold text-primary text-[14px] underline underline-offset-4 mb-2">
                Product Details (Raw Material / SFG)
              </h3>
              <table className="w-full  text-[11px] border text-left whitespace-nowrap ">
                <thead className="bg-primary/70">
                  <tr>
                    <th className="px-2 py-1 border-r border-primary">#</th>
                    <th className="px-2 py-1 border-r border-primary">
                      S. No.
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Sku Code
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Item Name
                    </th>
                    <th className="px-2 py-1 border-r border-primary">Type</th>
                    <th className="px-2 py-1 border-r border-primary">
                      Location
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Part Name
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Height (Inch)
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Width (Inch)
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Quantity
                    </th>
                    {/* <th className="px-2 py-1 border-r border-primary">
                      Rate (₹)
                    </th> */}
                    <th className="px-2 py-1 border-r border-primary">
                      Cutting Type
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Jobwork Type
                    </th>
                    <th className="px-2 py-1 border-r border-primary">
                      Vendor
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDetails.length > 0 ? (
                    filteredDetails.map((item, idx) => (
                      <tr key={idx} className="border-b border-primary">
                        <td className="px-2 py-1 border-r border-primary">
                          <input
                            type="checkbox"
                            checked={!!item.cuttingType}
                            id={idx}
                            className="accent-primary"
                          />
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {idx + 1}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.skuCode || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.itemName || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.type || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.location?.locationId || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.partName || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.height || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.width || "-"}
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          {item.grams
                            ? `${parseFloat((item.grams / 1000).toFixed(3))} kg`
                            : item.qty
                            ? parseFloat(Number(item.qty).toFixed(3))
                            : "-"}
                        </td>

                        {/* <td className="px-2 py-1 border-r border-primary">
                          {item.rate || "-"}
                        </td> */}
                        <td className="px-2 py-1 border-r border-primary">
                          <select
                            value={item.cuttingType || ""}
                            onChange={(e) => {
                              let updated = [...itemDetails];
                              const targetIndex = updated.findIndex(
                                (pd) => pd._id === item._id
                              );

                              if (targetIndex !== -1) {
                                updated[targetIndex].cuttingType =
                                  e.target.value; // ✅ direct assign
                                setItemDetails(updated);
                              }
                            }}
                          >
                            <option value="">Select</option>
                            {cuttingType.map((type, idx) => (
                              <option key={idx} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          <select
                            value={item.jobWorkType || ""}
                            onChange={(e) => {
                              let updated = [...itemDetails];
                              const targetIndex = updated.findIndex(
                                (pd) => pd._id === item._id
                              );

                              if (targetIndex !== -1) {
                                updated[targetIndex].jobWorkType =
                                  e.target.value; // ✅ direct assign
                                setItemDetails(updated);
                              }
                            }}
                          >
                            <option value="">Select</option>
                            {jobWorkType.map((type, idx) => (
                              <option key={idx} value={type}>
                                {type}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-2 py-1 border-r border-primary">
                          <select
                            className="disabled:cursor-not-allowed"
                            disabled={item.jobWorkType != "Outside Company"}
                            value={item.vendor || ""}
                            onChange={(e) => {
                              let updated = [...itemDetails];
                              const targetIndex = updated.findIndex(
                                (pd) => pd._id === item._id
                              );

                              if (targetIndex !== -1) {
                                updated[targetIndex].vendor = e.target.value; // ✅ direct assign
                                setItemDetails(updated);
                              }
                            }}
                          >
                            <option value="">Select</option>
                            {vendors.map((type, idx) => (
                              <option key={idx} value={type._id}>
                                {type.name}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-2 py-1 text-center" colSpan={8}>
                        No product details available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Final Save */}
          <div className="flex justify-end gap-4 mt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex items-center px-6 py-2 bg-primary hover:bg-primary/80 text-[#292926] font-semibold rounded cursor-pointer"
            >
              {loading ? (
                <>
                  <span className="mr-2">Updating</span>
                  <BeatLoader size={5} color="#292926" />
                </>
              ) : (
                "Update"
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 bg-gray-300 hover:bg-gray-400 text-[#292926] rounded cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateMI;
