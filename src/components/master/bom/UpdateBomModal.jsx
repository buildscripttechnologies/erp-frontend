import React, { useEffect, useState } from "react";
import axios from "../../../utils/axios";
import Select from "react-select";
import toast from "react-hot-toast";
import CreatableSelect from "react-select/creatable";
import { FiTrash2 } from "react-icons/fi";
import { BeatLoader } from "react-spinners";
import { capitalize } from "lodash";
import { calculateRate } from "../../../utils/calc";
import { generateConsumptionTable } from "../../../utils/consumptionTable";
import { getMaterialCalculationFields, getMaterialDimensionLabel, hasInvalidConsumptionOverride } from "../../../utils/materialCalculation";
import MaterialConsumptionOverride from "../MaterialConsumptionOverride";
import { useCategoryArrays } from "../../../data/dropdownData";
import { calculateCostingTotals, COSTING_DEFAULTS, formatCost } from "../../../utils/costing";
// import { plastic, slider, zipper } from "../../../data/dropdownData";

const UpdateBomModal = ({ bom, onClose, onSuccess }) => {
  const { fabric, slider, plastic, zipper } = useCategoryArrays();
  let categoryData = useCategoryArrays();
  const [form, setForm] = useState({
    ...bom,
  });

  const [productDetails, setProductDetails] = useState(
    bom?.productDetails?.map((detail) => ({
      ...detail,
      // baseQty: detail.baseQty || detail.qty / (bom.orderQty || 1),
      tempQty: detail.tempQty || detail.qty / (bom.orderQty || 1),
      tempGrams: detail.tempGrams || detail.grams / bom.orderQty, // ✅ ensure tempQty
    })) || []
  );

  const [rms, setRms] = useState([]);
  const [sfgs, setSfgs] = useState([]);
  const [fgs, setFgs] = useState([]);
  const [samples, setSamples] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [components, setComponents] = useState([]);

  const [newFiles, setNewFiles] = useState([]);
  const [existingFiles, setExistingFiles] = useState(bom.file || []);
  const [deletedFiles, setDeletedFiles] = useState([]);

  const [newPrintingFiles, setNewPrintingFiles] = useState([]);
  const [existingPrintingFiles, setExistingPrintingFiles] = useState(
    bom.printingFile || []
  );
  const [deletedPrintingFiles, setDeletedPrintingFiles] = useState([]);

  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [rmRes, sfgRes, fgRes, customerRes, sampleRes] =
          await Promise.all([
            axios.get("/rms/rm"),
            axios.get("/sfgs/get-all"),
            axios.get("/fgs/get-all"),
            axios.get("/customers/get-all"),
            axios.get("/samples/get-all"),
          ]);
        setRms(
          (rmRes.data.rawMaterials || []).map((i) => ({
            ...i,
            type: "RawMaterial",
          }))
        );
        setSfgs((sfgRes.data.data || []).map((i) => ({ ...i, type: "SFG" })));
        setFgs(fgRes.data.data || []);
        setCustomers(customerRes.data.data || []);
        setSamples(sampleRes.data.data || []);
        setComponents([...rms, ...sfgs, ...fgs]);
      } catch {
        toast.error("Failed to load dropdown data");
      }
    };
    fetchDropdownData();
  }, []);

  const materialOptions = [
    ...rms.map((rm) => ({
      label: `${rm.skuCode}: ${rm.itemName}${
        rm.description ? " - " + rm.description : ""
      }`,
      value: rm.id,
      type: "RawMaterial",
      sqInchRate: rm.sqInchRate || null,
      category: rm.itemCategory,
      baseQty: rm.baseQty,
      itemRate: rm.rate,
      itemName: rm.itemName,
      skuCode: rm.skuCode,
      ...getMaterialCalculationFields(rm),
    })),
    ...sfgs.map((sfg) => ({
      label: `${sfg.skuCode}: ${sfg.itemName}${
        sfg.description ? " - " + sfg.description : ""
      }`,
      value: sfg.id,
      type: "SFG",
      sqInchRate: sfg.sqInchRate || 1,
      category: sfg.itemCategory,
      baseQty: sfg.baseQty || 1,
      itemRate: sfg.unitRate || null,
      skuCode: sfg.skuCode,
    })),
  ];

  const productOptions = [
    ...fgs.map((fg) => ({
      label: `${fg.skuCode}: ${fg.itemName}${
        fg.description ? " - " + fg.description : ""
      }`,
      value: fg.id,
      type: "FG",
      fg: fg,
    })),
  ];

  const recalculateTotals = (
    updatedForm = form,
    updatedDetails = productDetails
  ) => {
    const {
      orderQty,
      rejection,
      QC,
      machineMaintainance,
      materialHandling,
      packaging,
      shipping,
      companyOverHead,
      indirectExpense,
      stitching,
      printing,
      others,
      B2B,
      D2C,
    } = updatedForm;

    const baseComponentRate = updatedDetails.reduce(
      (sum, comp) => sum + (Number(comp.rate) || 0),
      0
    );
    const totals = calculateCostingTotals({
      materialCost: baseComponentRate,
      ...updatedForm,
      orderQty,
    });

    setForm((prev) => ({
      ...prev,
      ...updatedForm,
      materialCost: formatCost(totals.materialCost),
      overheadAmount: formatCost(totals.overheadAmount),
      subtotalBeforeProfit: formatCost(totals.subtotalBeforeProfit),
      unitRate: formatCost(totals.unitRate),
      unitB2BRate: formatCost(totals.unitB2BRate),
      unitD2CRate: formatCost(totals.unitD2CRate),
      totalRate: formatCost(totals.totalRate),
      totalB2BRate: formatCost(totals.totalB2BRate),
      totalD2CRate: formatCost(totals.totalD2CRate),
    }));
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    const numericFields = [
      "height",
      "width",
      "depth",
      "orderQty",
      "qty",
      "sqInchRate",
      "rejection",
      "QC",
      "machineMaintainance",
      "materialHandling",
      "packaging",
      "shipping",
      "companyOverHead",
      "indirectExpense",
      "thread",
      "stitching",
      "printing",
      "others",
      "B2B",
      "D2C",
    ];
    const newValue = numericFields.includes(name)
      ? Number(value) || null
      : value;

    let updatedDetails = [...productDetails];

    if (name === "orderQty") {
      updatedDetails = productDetails.map((comp) => {
        const category = (comp.category || "").toLowerCase();

        if (plastic.includes(category)) {
          const grams = (Number(comp.tempGrams) || 0) * newValue;
          const qty = (Number(comp.tempQty) || 1) * newValue;
          return {
            ...comp,
            grams,
            qty: qty,
            rate: calculateRate({ ...comp, grams }, newValue, categoryData),
          };
        } else {
          const finalQty = (Number(comp.tempQty) || 0) * newValue;
          return {
            ...comp,
            qty: finalQty,
            rate: calculateRate(comp, finalQty, categoryData),
          };
        }
      });

      setProductDetails(updatedDetails);
    }

    recalculateTotals({ ...form, [name]: newValue }, updatedDetails);
    setForm((prev) => ({ ...prev, [name]: newValue }));
  };

  const updateComponent = (index, field, value) => {
    const updated = [...productDetails];
    const comp = updated[index];
    const orderQty = Number(form.orderQty) || 1;
    if (
      comp.cuttingType === "Accessories" &&
      (field === "isPrint" || field === "isPasting")
    ) {
      value = false;
    }

    if (field === "qty") {
      // user is entering per-unit qty or per-unit grams
      comp.tempQty = Number(value) || 0;
    } else if (field === "grams") {
      comp.tempGrams = Number(value) || 0;
    } else {
      comp[field] = value;
    }
    if (field === "cuttingType" && value === "Accessories") {
      comp.isPrint = false;
      comp.isPasting = false;
    }
    const category = (comp.category || "").toLowerCase();

    if (plastic.includes(category)) {
      // scale grams with orderQty
      comp.grams = (comp.tempGrams || 0) * orderQty;
      comp.qty = (comp.tempQty || 0) * orderQty; // qty here is just "number of orders"
    } else {
      // all other categories → qty = tempQty × orderQty
      comp.qty = (comp.tempQty || 0) * orderQty;
    }

    comp.rate = calculateRate(comp, comp.qty, categoryData);

    updated[index] = comp;
    setProductDetails(updated);
    recalculateTotals(form, updated);
  };

  const handleAddComponent = () => {
    setProductDetails((prev) => [
      ...prev,
      {
        itemId: "",
        type: "",
        category: "",
        tempQty: 0,
        tempGrams: 0,
        qty: 0,
        grams: 0,
        partName: "",
        height: 0,
        width: 0,
        // depth: 0,
        rate: 0,
        label: "",
        baseQty: 0,
        itemRate: 0,
        isPrint: false,
        isPasting: false,
        cuttingType: "",
      },
    ]);
  };

  const removeComponent = (index) => {
    const updated = [...productDetails];
    updated.splice(index, 1);
    setProductDetails(updated);
    recalculateTotals(form, updated);
  };

  const handleSubmit = async () => {
    if (hasInvalidConsumptionOverride(productDetails)) return toast.error("Override reason is required for every manual consumption override");
    setLoading(true);
    if (!form.partyName || !form.productName || !form.orderQty) {
      setLoading(false);
      return toast.error("Please fill all required fields");
    }
    const hasEmpty = productDetails.some(
      (c) =>
        !c.itemId || c.qty <= 0 || c.height <= 0 || c.width <= 0 || !c.partName
    );
    // if (hasEmpty) {
    //   setLoading(false);
    //   return toast.error("Please fill or remove all incomplete RM/SFG rows");
    // }
    try {
      const consumptionTable = generateConsumptionTable(
        productDetails,
        categoryData
      );
      console.log("c tab", consumptionTable);

      const formData = new FormData();
      const payload = {
        ...form,
        productDetails: productDetails.map(({ label, ...rest }) => rest),
        consumptionTable,
        deletedFiles,
        deletedPrintingFiles,
      };
      formData.append("data", JSON.stringify(payload));

      newFiles.forEach((file) => {
        formData.append("files", file);
      });
      newPrintingFiles.forEach((file) => {
        formData.append("printingFiles", file);
      });

      const res = await axios.patch(`/boms/update/${bom._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.data.status === 403) return toast.error(res.data.message);

      toast.success("Bill of Materials updated successfully");
      onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update Bill of Materials");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-lg border border-primary text-black">
        {/* Header */}
        <div className="flex justify-between items-center sticky top-0 p-4 bg-white z-10">
          <h2 className="text-xl font-semibold">Update Bill of Material</h2>
          <button
            onClick={onClose}
            className="text-black hover:text-red-500 font-bold text-xl cursor-pointer"
          >
            ×
          </button>
        </div>

        <div className="px-4 pb-5">
          {/* Form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm ">
            <div>
              <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                Product Name
              </label>
              <Select
                styles={{
                  control: (base, state) => ({
                    ...base,
                    borderColor: "var(--color-primary)",
                    boxShadow: state.isFocused
                      ? "0 0 0 1px var(--color-primary)"
                      : "none",
                    "&:hover": {
                      borderColor: "var(--color-primary)",
                    },
                  }),
                }}
                options={productOptions}
                placeholder="Select or Type FG Product"
                onCreateOption={(val) => setForm({ ...form, productName: val })}
                value={
                  form.productName
                    ? { label: form.productName, value: form.productName }
                    : null
                }
                onChange={(e) => {
                  let selectedProduct = null;

                  if (e.type === "FG") {
                    selectedProduct = e.fg;
                    // setForm({ ...form, productName: selectedProduct.itemName });
                  } else if (e.type === "SAMPLE") {
                    selectedProduct = e.sample;
                    // setForm({
                    //   ...form,
                    //   productName: selectedProduct.product.name,
                    // });
                  }

                  setForm({
                    productName:
                      selectedProduct.itemName ||
                      selectedProduct.product.name ||
                      "",
                    sampleNo: selectedProduct.sampleNo,
                    partyName: selectedProduct.partyName || "",
                    orderQty: selectedProduct.orderQty || 1,
                    height: selectedProduct.height || 0,
                    width: selectedProduct.width || 0,
                    depth: selectedProduct.depth || 0,
                    B2B: selectedProduct.B2B ?? COSTING_DEFAULTS.B2B,
                    D2C: selectedProduct.D2C || 0,
                    rejection: selectedProduct.rejection ?? COSTING_DEFAULTS.rejection,
                    QC: selectedProduct.QC ?? COSTING_DEFAULTS.QC,
                    machineMaintainance:
                      selectedProduct.machineMaintainance ?? COSTING_DEFAULTS.machineMaintainance,
                    materialHandling: selectedProduct.materialHandling ?? COSTING_DEFAULTS.materialHandling,
                    packaging: selectedProduct.packaging ?? COSTING_DEFAULTS.packaging,
                    shipping: selectedProduct.shipping ?? COSTING_DEFAULTS.shipping,
                    companyOverHead: selectedProduct.companyOverHead ?? COSTING_DEFAULTS.companyOverHead,
                    indirectExpense: selectedProduct.indirectExpense ?? COSTING_DEFAULTS.indirectExpense,
                    thread: selectedProduct.thread || 0,
                    stitching: selectedProduct.stitching || 0,
                    printing: selectedProduct.printing || 0,
                    others: selectedProduct.others || 0,
                    unitRate: selectedProduct.unitRate || 0,
                    unitB2BRate: selectedProduct.unitB2BRate || 0,
                    unitD2CRate: selectedProduct.unitD2CRate || 0,
                  });

                  if (!selectedProduct) return;

                  const allDetails = [
                    ...(selectedProduct.rm || []),
                    ...(selectedProduct.sfg || []),
                    ...(selectedProduct.productDetails || []),
                  ];

                  const enrichedDetails = allDetails.map((item) => ({
                    itemId: item.itemId || item.id || "",
                    type: item.type,
                    tempQty: item.qty || 0,
                    tempGrams: item.grams || 0,
                    qty: item.qty || 0,
                    category: item.category || "",
                    grams: item.grams || 0,
                    height: item.height || "",
                    width: item.width || "",
                    panno: item.panno || 0,
                    rate: item.rate || "",
                    sqInchRate: item.sqInchRate || "",
                    partName: item.partName || "",
                    baseQty: item.baseQty || 0,
                    itemRate: item.itemRate || 0,
                    itemName: item.itemName || "",
                    skuCode: item.skuCode || "",
                    isPasting: item.isPasting,
                    isPrint: item.isPrint,
                    // depth: item.depth || "",
                    label: `${item.skuCode}: ${item.itemName}${
                      item.description ? ` - ${item.description}` : ""
                    }`,
                  }));

                  setProductDetails(enrichedDetails);
                }}
              />
            </div>

            <div>
              <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                Party Name
              </label>
              <CreatableSelect
                styles={{
                  control: (base, state) => ({
                    ...base,
                    borderColor: "var(--color-primary)",
                    boxShadow: state.isFocused
                      ? "0 0 0 1px var(--color-primary)"
                      : "none",
                    "&:hover": {
                      borderColor: "var(--color-primary)",
                    },
                  }),
                }}
                options={customers.map((c) => ({
                  label: c.customerName,
                  value: c.customerName?.trim(),
                }))}
                placeholder="Select or Type Customer"
                onChange={(e) => setForm({ ...form, partyName: e?.value })}
                onCreateOption={(val) => setForm({ ...form, partyName: val })}
                value={
                  form.partyName
                    ? { label: form.partyName, value: form.partyName }
                    : null
                }
              />
            </div>

            <div className="flex flex-col">
              <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                Order Qty
              </label>
              <input
                type="number"
                placeholder="Order Qty"
                name="orderQty"
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition"
                value={form.orderQty}
                onChange={(e) => handleFormChange(e)}
              />
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-2">
              <div className="flex flex-col w-full">
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Date
                </label>
                <input
                  type="date"
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition"
                  value={
                    form.date
                      ? new Date(form.date).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
              <div className="flex flex-col w-full">
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Delivery Date
                </label>
                <input
                  type="date"
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition"
                  value={
                    form.deliveryDate
                      ? new Date(form.deliveryDate).toISOString().split("T")[0]
                      : ""
                  }
                  onChange={(e) =>
                    setForm({ ...form, deliveryDate: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="flex flex-col ">
              <div className="">
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Product Files
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setNewFiles([...e.target.files])}
                  className="block w-full text-sm text-gray-600 cursor-pointer bg-white border border-primary rounded focus:outline-none focus:ring-2 focus:ring-primary file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary/20 file:text-black hover:file:bg-primary/10 file:cursor-pointer"
                />
              </div>
              <div className="flex flex-col  mt-2">
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Existing Product Files
                </label>
                {existingFiles.length === 0 && (
                  <p className="text-sm text-gray-500">
                    No product files uploaded.
                  </p>
                )}

                {existingFiles.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center bg-primary/20 border border-primary rounded p-1"
                  >
                    <a
                      href={file.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-black underline break-all"
                    >
                      {file.fileName}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletedFiles([...deletedFiles, file]);
                        setExistingFiles(
                          existingFiles.filter((_, i) => i !== idx)
                        );
                      }}
                      className="text-red-500 flex items-center gap-0.5 text-xs hover:underline cursor-pointer"
                    >
                      <FiTrash2 /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col ">
              <div>
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Printing Files
                </label>
                <input
                  type="file"
                  multiple
                  onChange={(e) => setNewPrintingFiles([...e.target.files])}
                  className="block w-full text-sm text-gray-600 cursor-pointer bg-white border border-primary rounded focus:outline-none focus:ring-2 focus:ring-primary file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary/20 file:text-black hover:file:bg-primary/10 file:cursor-pointer"
                />
              </div>
              <div className="flex flex-col mt-2">
                <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                  Existing Printing Files
                </label>
                {existingPrintingFiles.length === 0 && (
                  <p className="text-sm text-gray-500">
                    No printing files uploaded.
                  </p>
                )}

                {existingPrintingFiles.map((file, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center bg-primary/20 border border-primary rounded p-1"
                  >
                    <a
                      href={file.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-black underline break-all"
                    >
                      {file.fileName}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setDeletedPrintingFiles([
                          ...deletedPrintingFiles,
                          file,
                        ]);
                        setExistingPrintingFiles(
                          existingPrintingFiles.filter((_, i) => i !== idx)
                        );
                      }}
                      className="text-red-500 flex items-center gap-0.5 text-xs hover:underline cursor-pointer"
                    >
                      <FiTrash2 /> Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-col my-2">
            <div>
              <h2 className="font-semibold mb-1">Product Size</h2>
            </div>
            <div className="p-2 border text-[12px] border-primary rounded grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 ">
              <div className="flex flex-col">
                <label className="font-semibold mb-1">Height (Inch)</label>
                <input
                  type="number"
                  name="height"
                  placeholder="Height (Inch)"
                  value={form.height}
                  onChange={(e) => handleFormChange(e)}
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                />
              </div>
              <div className="flex flex-col">
                <label className="font-semibold mb-1">Width (Inch)</label>
                <input
                  type="number"
                  name="width"
                  placeholder="Width (Inch)"
                  value={form.width}
                  onChange={(e) => handleFormChange(e)}
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                />
              </div>

              <div className="flex flex-col">
                <label className="font-semibold mb-1">Depth (Inch)</label>
                <input
                  type="number"
                  name="depth"
                  placeholder="Depth (Inch)"
                  value={form.depth}
                  onChange={(e) => handleFormChange(e)}
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                />
              </div>
            </div>
          </div>

          {/* Components Section */}
          <div>
            <h3 className="font-bold text-[14px] my-2 text-primary underline">
              RM/SFG Components
            </h3>

            <div className="flex flex-col gap-4">
              {productDetails.map((comp, index) => (
                <div
                  key={index}
                  className="border border-primary rounded p-3 flex flex-col gap-2"
                >
                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 ${
                      comp.category == "plastic" || comp.category == "non woven"
                        ? "md:grid-cols-8"
                        : "md:grid-cols-7"
                    } md:grid-cols-8 gap-3`}
                  >
                    <div className="flex flex-col md:col-span-2">
                      <label className="text-[12px] font-semibold mb-[2px] text-black">
                        Component{" "}
                        <span className="text-primary capitalize">
                          {comp.category ? `● ${comp.category}` : ""}
                        </span>
                      </label>
                      <Select
                        className="w-full"
                        required
                        value={materialOptions.find(
                          (opt) => opt.value === comp.itemId
                        )}
                        options={materialOptions}
                        onChange={(e) => {
                          updateComponent(index, "itemId", e.value);
                          updateComponent(index, "type", e.type);
                          updateComponent(index, "label", e.label);
                          updateComponent(index, "sqInchRate", e.sqInchRate);
                          updateComponent(index, "category", e.category);
                          updateComponent(index, "baseQty", e.baseQty);
                          updateComponent(index, "qty", e.qty);
                          updateComponent(index, "itemRate", e.itemRate);
                          updateComponent(index, "itemName", e.itemName);
                          updateComponent(index, "skuCode", e.skuCode);
                          Object.entries(getMaterialCalculationFields(e)).forEach(([field, value]) => updateComponent(index, field, value));
                        }}
                        styles={{
                          control: (base, state) => ({
                            ...base,
                            borderColor: "var(--color-primary)",
                            boxShadow: state.isFocused
                              ? "0 0 0 1px var(--color-primary)"
                              : "none",
                            "&:hover": {
                              borderColor: "var(--color-primary)",
                            },
                          }),
                        }}
                      />
                    </div>

                    {/* Component detail fields */}
                    {[
                      "partName",
                      "height",
                      "width",
                      "qty",
                      "rate",
                    ].map((field) => {
                      // Hide based on category
                      if (
                        slider.includes(comp.category?.toLowerCase()) &&
                        (field === "height" || field === "width")
                      )
                        return null;

                      // if (
                      //   plastic.includes(
                      //     comp.category?.toLowerCase()
                      //   ) &&
                      //   field === "qty"
                      // ) {
                      //   return null; // hide qty
                      // }
                      if (
                        !plastic.includes(comp.category?.toLowerCase()) &&
                        field === "grams"
                      ) {
                        return null; // hide grams for others
                      }
                      // ✅ Add this new rule for zipper
                      if (
                        zipper.includes(comp.category?.toLowerCase()) &&
                        field === "height"
                      ) {
                        return null; // hide height only for zipper
                      }
                      if (
                        comp.category?.toLowerCase() === "ld cord" &&
                        field === "height"
                      ) {
                        return null; // hide height only for zipper
                      }

                      return (
                        <div className="flex flex-col" key={field}>
                          <label className="text-[12px] font-semibold mb-[2px] text-black capitalize">
                            {field === "partName"
                              ? "Part Name"
                              : field === "qty"
                              ? "Qty"
                              : field === "grams"
                              ? "Weight (gm)"
                              : field === "rate"
                              ? "Rate"
                              : getMaterialDimensionLabel(comp, field, categoryData)}
                          </label>
                          <input
                            type={
                              ["partName"].includes(field) ? "text" : "number"
                            }
                            placeholder={
                              field === "partName"
                                ? "Item Part Name"
                                : field === "grams"
                                ? "Weight in grams"
                                : field === "qty"
                                ? "qty"
                                : `${field}`
                            }
                            className="p-1.5 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition"
                            value={comp[field] || ""}
                            onChange={(e) =>
                              updateComponent(index, field, e.target.value)
                            }
                          />
                        </div>
                      );
                    })}
                  </div>

                      <MaterialConsumptionOverride material={comp} categoryData={categoryData} onChange={(field, value) => updateComponent(index, field, value)} />
                      <div className="mt-2 flex w-full justify-between">
                    <div className="flex gap-4 items-center">
                      {/* Cutting Type Dropdown */}
                      <select
                        className="border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition px-2 py-1 text-sm"
                        value={comp.cuttingType || ""}
                        onChange={(e) =>
                          updateComponent(index, "cuttingType", e.target.value)
                        }
                      >
                        <option value="">Cutting Type</option>
                        <option value="Slitting Cutting">
                          Slitting Cutting
                        </option>
                        <option value="Cutting">Cutting</option>
                        <option value="Press Cutting">Press Cutting</option>
                        <option value="Laser Cutting">Laser Cutting</option>
                        <option value="Table Cutting">Table Cutting</option>
                        <option value="Mini cutting machine">Mini cutting machine</option>
                        <option value="Cutting Machine">Cutting Machine</option>
                        <option value="Cutting Table -1">Cutting Table -1</option>
                        <option value="Cutting Table -2">Cutting Table -2</option>
                        <option value="Accessories">Accessories</option>
                      </select>

                      {/* Print Checkbox */}
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={comp.isPrint || false}
                          onChange={(e) =>
                            updateComponent(index, "isPrint", e.target.checked)
                          }
                          className="rounded border-gray-300 accent-primary"
                        />
                        Print
                      </label>
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={comp.isPasting || false}
                          onChange={(e) =>
                            updateComponent(
                              index,
                              "isPasting",
                              e.target.checked
                            )
                          }
                          className="rounded border-gray-300 accent-primary"
                        />
                        Pasting
                      </label>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      className="text-red-600 text-xs hover:underline flex gap-1 cursor-pointer items-center"
                      onClick={() => removeComponent(index)}
                    >
                      <FiTrash2 /> Remove
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => handleAddComponent({ label: "", value: "" })}
                className="bg-primary hover:bg-primary/80 text-secondary px-3 py-1 rounded flex items-center gap-1 mt-2 cursor-pointer w-fit text-sm"
              >
                + Add RM/SFG
              </button>
            </div>
          </div>

          {/* <div className="bg-primary w-full h-[1px] my-5"></div> */}

          {/* bottom fields */}
          {/* <div className="sm:text-[12px] mb-3 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
            <div className="flex flex-col">
              <label className="font-semibold mb-1">B2B (%)</label>
              <input
                type="number"
                name="B2B"
                placeholder="B2B"
                value={form.B2B}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">D2C (%)</label>
              <input
                type="number"
                name="D2C"
                placeholder="D2C"
                value={form.D2C}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Rejection (%)</label>
              <input
                type="number"
                name="rejection"
                placeholder="Rejection"
                value={form.rejection}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">QC (%)</label>
              <input
                type="number"
                name="QC"
                placeholder="QC"
                value={form.QC}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">
                Machine Maintainance (%)
              </label>
              <input
                type="number"
                name="machineMaintainance"
                placeholder="Machine Maintainance"
                value={form.machineMaintainance}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">
                Material Handling (%)
              </label>
              <input
                type="number"
                name="materialHandling"
                placeholder="Material Handling"
                value={form.materialHandling}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Packaging (%)</label>
              <input
                type="number"
                name="packaging"
                placeholder="Packaging"
                value={form.packaging}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Shipping (%)</label>
              <input
                type="number"
                name="shipping"
                placeholder="Shipping"
                value={form.shipping}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Company OverHead (%)</label>
              <input
                type="number"
                name="companyOverHead"
                placeholder="Company OverHead"
                value={form.companyOverHead}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Indirect Expense (%)</label>
              <input
                type="number"
                name="indirectExpense"
                placeholder="Indirect Expense"
                value={form.indirectExpense}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Thread (₹)</label>
              <input
                type="number"
                name="thread"
                placeholder="Thread"
                value={form.thread || 0}
                onChange={handleFormChange}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Stitching (₹)</label>
              <input
                type="number"
                name="stitching"
                placeholder="Stitching"
                value={form.stitching}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                required
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Print/Emb (₹)</label>
              <input
                type="number"
                name="printing"
                placeholder="Print/Emb"
                value={form.printing}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                required
              />
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">Others (₹)</label>
              <input
                type="number"
                name="others"
                placeholder="Others"
                value={form.others}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Unit Rate (₹)</label>
              <input
                disabled
                type="number"
                name="unitRate"
                placeholder="Unit Rate"
                value={form.unitRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
                required
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Unit B2B (₹)</label>
              <input
                disabled
                type="number"
                name="unitB2BRate"
                placeholder="Unit B2B"
                value={form.unitB2BRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
                required
              />
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">Unit D2C (₹)</label>
              <input
                disabled
                type="number"
                name="unitD2CRate"
                placeholder="Unit D2C"
                value={form.unitD2CRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Total Rate (₹)</label>
              <input
                disabled
                type="number"
                name="totalRate"
                placeholder="Total Rate"
                value={form.totalRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Total B2B (₹)</label>
              <input
                disabled
                type="number"
                name="totalB2BRate"
                placeholder="Total B2B"
                value={form.totalB2BRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Total D2C (₹)</label>
              <input
                disabled
                type="number"
                name="totalD2CRate"
                placeholder="total D2C"
                value={form.totalD2CRate}
                onChange={(e) => handleFormChange(e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
              />
            </div>
          </div> */}

          {/* Footer */}
          <div className="flex justify-end">
            <button
              disabled={loading}
              onClick={handleSubmit}
              className="flex items-center bg-primary text-secondary px-6 py-2 rounded hover:bg-primary/80 cursor-pointer"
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateBomModal;
