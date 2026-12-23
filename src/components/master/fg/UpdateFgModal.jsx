import React, { useEffect, useRef, useState } from "react";
import axios from "../../../utils/axios";
import toast from "react-hot-toast";
import { FiPlus, FiMinus, FiTrash2 } from "react-icons/fi";
import { BeatLoader } from "react-spinners";
import Select from "react-select";
import { calculateRate } from "../../../utils/calc";
import { getMaterialCalculationFields, hasInvalidConsumptionOverride } from "../../../utils/materialCalculation";
import MaterialConsumptionOverride from "../MaterialConsumptionOverride";
import { useCategoryArrays } from "../../../data/dropdownData";
import { calculateCostingTotals, formatCost } from "../../../utils/costing";
// import { zipper, plastic, slider } from "../../../data/dropdownData";

const UpdateFgModal = ({ fg, onClose, onUpdated }) => {
  const { fabric, slider, plastic, zipper } = useCategoryArrays();
  let categoryData = useCategoryArrays();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(false);
  const [components, setComponents] = useState([]);
  const [uoms, setUoms] = useState([]);
  const [locations, setLocations] = useState([]);
  const [existingFiles, setExistingFiles] = useState(fg.files || []);
  const [deletedFileIds, setDeletedFileIds] = useState([]);
  const [newFiles, setNewFiles] = useState([]);

  const [newPrintingFiles, setNewPrintingFiles] = useState([]);
  const [existingPrintingFiles, setExistingPrintingFiles] = useState(
    fg.printingFile || []
  );
  const [deletedPrintingFiles, setDeletedPrintingFiles] = useState([]);

  const [editSku, setEditSku] = useState(false);

  const skuCodeRef = useRef(null);

  const handleSkuChange = () => {
    setEditSku(true); // make editSku true
    setTimeout(() => {
      if (skuCodeRef.current) {
        skuCodeRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        skuCodeRef.current.focus();
      }
    }, 100); // small delay to ensure UI updates
  };

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [uomRes, rmRes, sfgRes, locRes] = await Promise.all([
          axios.get("/uoms/all-uoms?limit=1000"),
          axios.get("/rms/rm"),
          axios.get("/sfgs/get-all?limit=1000"),
          axios.get("/locations/get-all"),
        ]);

        setUoms(uomRes.data.data || []);
        setLocations(locRes.data.data || []);

        const raw = (rmRes.data.rawMaterials || []).map((r) => ({
          ...r,
          type: "RM",
        }));
        const sfgList = (sfgRes.data.data || []).map((s) => ({
          ...s,
          type: "SFG",
        }));
        setComponents([...raw, ...sfgList]);
      } catch (err) {
        toast.error("Dropdown loading failed");
      }
    };

    fetchDropdowns();
  }, []);

  useEffect(() => {
    if (fg) {
      const mappedMaterials = [];

      (fg.rm || []).forEach((r) => {
        mappedMaterials.push({
          itemId: r.id,
          partName: r.partName,
          height: r.height,
          width: r.width,
          // depth: r.depth,
          qty: r.qty,
          grams: r.grams,
          rate: r.rate,
          sqInchRate: r.sqInchRate,
          category: r.category,
          itemRate: r.itemRate,
          baseQty: r.baseQty,
          isPrint: r.isPrint,
          isPasting: r.isPasting,
          cuttingType: r.cuttingType,
        });
      });
      (fg.sfg || []).forEach((s) => {
        mappedMaterials.push({
          itemId: s.id,
          partName: s.partName,
          height: s.height,
          width: s.width,
          // depth: s.depth,
          qty: s.qty,
          grams: s.grams,
          rate: s.rate,
          sqInchRate: s.sqInchRate,
          category: s.category,
          itemRate: s.itemRate,
          baseQty: s.baseQty,
          isPrint: s.isPrint,
          isPasting: s.isPasting,
          cuttingType: s.cuttingType,
        });
      });

      setForm({
        skuCode: fg.skuCode || "",
        itemName: fg.itemName || "",
        description: fg.description || "",
        hsnOrSac: fg.hsnOrSac || "",
        qualityInspectionNeeded: fg.qualityInspectionNeeded,
        location: fg.location?._id || fg.location || "",
        gst: fg.gst || "",
        status: fg.status || "Active",
        UOM: fg.uom || "",
        height: fg.height,
        width: fg.width,
        depth: fg.depth,
        stitching: fg.stitching,
        printing: fg.printing,
        others: fg.others,
        thread: fg.thread || 0,
        unitRate: fg.unitRate,
        unitB2BRate: fg.unitB2BRate,
        unitD2CRate: fg.unitD2CRate,
        // totalRate: fg.totalRate,
        // totalB2BRate: fg.totalB2BRate,
        // totalD2CRate: fg.totalD2CRate,
        B2B: fg.B2B,
        D2C: fg.D2C,
        rejection: fg.rejection,
        QC: fg.QC,
        machineMaintainance: fg.machineMaintainance,
        materialHandling: fg.materialHandling,
        packaging: fg.packaging,
        shipping: fg.shipping,
        companyOverHead: fg.companyOverHead,
        indirectExpense: fg.indirectExpense,
        file: [],
        printingFile: [],
        materials: mappedMaterials,
        isSample: fg.isSample,
      });
    }
  }, [fg]);

  const recalculateTotals = (updatedForm) => {
    const {
      qty,
      rejection = 0,
      QC = 0,
      machineMaintainance = 0,
      materialHandling = 0,
      packaging = 0,
      shipping = 0,
      companyOverHead = 0,
      indirectExpense = 0,
      stitching = 0,
      printing = 0,
      others = 0,
      B2B = 0,
      D2C = 0,
      materials = [],
    } = updatedForm;

    const baseComponentRate = materials.reduce(
      (sum, mat) => sum + (Number(mat.rate) || 0),
      0
    );

    const totals = calculateCostingTotals({
      materialCost: baseComponentRate,
      ...updatedForm,
      orderQty: 1,
    });

    return {
      ...updatedForm,
      materialCost: formatCost(totals.materialCost),
      overheadAmount: formatCost(totals.overheadAmount),
      subtotalBeforeProfit: formatCost(totals.subtotalBeforeProfit),
      unitRate: formatCost(totals.unitRate),
      unitB2BRate: formatCost(totals.unitB2BRate),
      unitD2CRate: formatCost(totals.unitD2CRate),
      // totalRate: Number(unitRate * qty).toFixed(3),
      // totalB2BRate: Number(unitB2BRate * qty).toFixed(3),
      // totalD2CRate: Number(unitD2CRate * qty).toFixed(3),
    };
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    const numericFields = [
      "height",
      "width",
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

    setForm((prev) =>
      recalculateTotals({
        ...prev,
        [name]:
          name === "file" || name == "printingFile"
            ? Array.from(files)
            : numericFields.includes(name)
            ? Number(value) || 0
            : value,
      })
    );
  };

  const handleMaterialChange = (index, field, value) => {
    const updated = [...form.materials];
    const comp = updated[index];
    const orderQty = 1;
    if (
      comp.cuttingType === "Accessories" &&
      (field === "isPrint" || field === "isPasting")
    ) {
      value = false;
    }
    const category = (comp.category || "").toLowerCase();
    if (field === "qty") {
      // user is entering per-unit qty or per-unit grams
      comp.qty = Number(value) || 0;
    } else if (field === "grams") {
      comp.grams = Number(value) || 0;
    } else {
      comp[field] = value;
    }
    if (field === "cuttingType" && value === "Accessories") {
      comp.isPrint = false;
      comp.isPasting = false;
    }

    // if (["plastic", "non woven","ld cord"].includes(category)) {
    //   // scale grams with orderQty
    //   comp.grams = (comp.tempQty || 0) * orderQty;
    //   comp.qty = orderQty; // qty here is just "number of orders"
    // } else {
    //   // all other categories → qty = tempQty × orderQty
    //   comp.qty = (comp.tempQty || 0) * orderQty;
    // }

    comp.rate = calculateRate(comp, comp.qty, categoryData);

    setForm((prev) =>
      recalculateTotals({
        ...prev,
        materials: updated,
      })
    );
  };

  const addMaterial = () => {
    setForm((prev) => ({
      ...prev,
      materials: [
        ...prev.materials,
        {
          itemId: "",
          partName: "",
          height: "",
          width: "",
          qty: 0,
          grams: 0,
          rate: 0,
          sqInchRate: "",
          category: "",
          itemRate: 0,
          baseQty: 0,
          isPrint: false,
          isPasting: false,
          cuttingType: "",
        },
      ],
    }));
  };

  const removeMaterial = (index) => {
    const updated = [...form.materials];
    updated.splice(index, 1);
    setForm((prev) => ({ ...prev, materials: updated }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (hasInvalidConsumptionOverride(form.materials)) return toast.error("Override reason is required for every manual consumption override");
    setLoading(true);
    try {
      const payload = new FormData();

      const rm = [];
      const sfgNested = [];

      form.materials.forEach((mat) => {
        const match = components.find((c) => c.id == mat.itemId);
        if (!match || !mat.qty) return;
        if (match.type === "RM") {
          rm.push({
            rmid: match.id,
            partName: mat.partName,
            height: Number(mat.height),
            width: Number(mat.width),
            // depth: Number(mat.depth),
            qty: Number(mat.qty),
            grams: Number(mat.grams),
            rate: Number(mat.rate),
            sqInchRate: Number(mat.sqInchRate),
            category: mat.category,
            itemRate: Number(mat.itemRate),
            baseQty: Number(mat.baseQty),
            isPrint: mat.isPrint,
            isPasting: mat.isPasting,
            cuttingType: mat.cuttingType,
            ...getMaterialCalculationFields(mat),
            consumptionOverride: mat.consumptionOverride,
            consumptionOverrideReason: mat.consumptionOverrideReason,
          });
        } else {
          sfgNested.push({
            sfgid: match.id,
            partName: mat.partName,
            height: Number(mat.height),
            width: Number(mat.width),
            // depth: Number(mat.depth),
            qty: Number(mat.qty),
            grams: Number(mat.grams),
            rate: Number(mat.rate),
            sqInchRate: Number(mat.sqInchRate),
            category: mat.category,
            itemRate: Number(mat.itemRate),
            baseQty: Number(mat.baseQty),
            isPrint: mat.isPrint,
            isPasting: mat.isPasting,
            cuttingType: mat.cuttingType,
            ...getMaterialCalculationFields(mat),
            consumptionOverride: mat.consumptionOverride,
            consumptionOverrideReason: mat.consumptionOverrideReason,
          });
        }
      });

      const data = {
        skuCode: form.skuCode,
        itemName: form.itemName,
        description: form.description,
        hsnOrSac: form.hsnOrSac,
        qualityInspectionNeeded: form.qualityInspectionNeeded,
        location: form.location,
        status: form.status,
        gst: form.gst,
        UOM: form.UOM,
        height: form.height,
        width: form.width,
        depth: form.depth,
        thread: form.thread,
        stitching: form.stitching,
        printing: form.printing,
        others: form.others,
        unitRate: form.unitRate,
        unitB2BRate: form.unitB2BRate,
        unitD2CRate: form.unitD2CRate,
        totalRate: form.totalRate,
        totalB2BRate: form.totalB2BRate,
        totalD2CRate: form.totalD2CRate,
        materialCost: form.materialCost,
        overheadAmount: form.overheadAmount,
        subtotalBeforeProfit: form.subtotalBeforeProfit,
        B2B: form.B2B,
        D2C: form.D2C,
        rejection: form.rejection,
        QC: form.QC,
        machineMaintainance: form.machineMaintainance,
        materialHandling: form.materialHandling,
        packaging: form.packaging,
        shipping: form.shipping,
        companyOverHead: form.companyOverHead,
        indirectExpense: form.indirectExpense,
        rm,
        isSample: editSku ? false : form.isSample,
        sfg: sfgNested,
        deletedFiles: deletedFileIds,
        deletedPrintingFiles: deletedPrintingFiles,
      };

      // console.log("data", data);
      newFiles.forEach((file) => {
        payload.append("files", file);
      });
      newPrintingFiles.forEach((file) => {
        payload.append("printingFiles", file);
      });

      payload.append("data", JSON.stringify(data));

      if (form.file.length) {
        form.file.forEach((file) => payload.append("files", file));
      }
      if (form.printingFile.length) {
        form.printingFile.forEach((file) =>
          payload.append("printingFiles", file)
        );
      }

      let res = await axios.patch(`/fgs/edit/${fg.id}`, payload);
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      toast.success("FG updated successfully");
      onUpdated();
    } catch (err) {
      console.log("err", err);

      toast.error(err.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

  const groupedOptions = [
    {
      label: "Raw Materials",
      options: components
        .filter((c) => c.type === "RM")
        .map((c) => ({
          value: c.id,
          label: `${c.skuCode} - ${c.itemName} - ${c.description}`,
          sqInchRate: c.sqInchRate || null,
          category: c.itemCategory || null,
          baseQty: c.baseQty || null,
          itemRate: c.rate || null,
          ...getMaterialCalculationFields(c),
        })),
    },
    {
      label: "Semi-Finished Goods",
      options: components
        .filter((c) => c.type === "SFG")
        .map((c) => ({
          value: c.id,
          label: `${c.skuCode} - ${c.itemName} - ${c.description}`,
          sqInchRate: c.sqInchRate || 1,
          category: c.itemCategory || null,
          baseQty: c.baseQty || 1,
          itemRate: c.unitRate || null,
          ...getMaterialCalculationFields(c),
        })),
    },
  ];

  if (!form) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-white w-[95vw] max-w-4xl p-6 rounded-lg border border-primary overflow-y-auto max-h-[90vh]">
        <div className="text-xl flex flex-wrap justify-between font-bold mb-4 text-primary">
          <h2>Edit FG Item</h2>{" "}
          {form.isSample ? (
            <span className="bg-primary text-secondary text-base px-2 py-1 rounded">
              Sample Product
            </span>
          ) : (
            ""
          )}
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Sku Code</label>
              <input
                disabled={!editSku}
                ref={skuCodeRef}
                name="skuCode"
                placeholder="Sku Code"
                value={form.skuCode}
                onChange={handleChange}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
                required
              />
            </div>
            <div className="flex flex-col">
              <label className="font-semibold mb-1">Item Name</label>
              <input
                name="itemName"
                placeholder="Item Name"
                value={form.itemName}
                onChange={handleChange}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                required
              />
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">HSN/SAC</label>
              <input
                name="hsnOrSac"
                placeholder="HSN/SAC"
                value={form.hsnOrSac}
                onChange={handleChange}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">GST %</label>
              <input
                name="gst"
                placeholder="GST %"
                value={form.gst}
                onChange={handleChange}
                className="p-2 border border-primary rounded  focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              />
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">UOM</label>
              <select
                name="UOM"
                value={form.UOM}
                onChange={handleChange}
                className="p-2 border border-primary rounded cursor-pointer focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              >
                <option value={form.UOM}>{form.UOM}</option>
                {uoms.map((u) => (
                  <option key={u._id} value={u.unitName}>
                    {u.unitName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">Quality Inspection</label>
              <select
                name="qualityInspectionNeeded"
                value={form.qualityInspectionNeeded}
                onChange={handleChange}
                className="p-2 border border-primary rounded cursor-pointer focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              >
                <option value={true}>Required</option>
                <option value={false}>Not-required</option>
              </select>
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">Location</label>
              <select
                name="location"
                value={form.location}
                onChange={handleChange}
                className="p-2 border border-primary rounded cursor-pointer focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              >
                <option value="">Select Location</option>
                {locations.map((l) => (
                  <option key={l._id} value={l.locationId}>
                    {l.locationId}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className="font-semibold mb-1">Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="p-2 border border-primary rounded cursor-pointer focus:border-2 focus:border-primary focus:outline-none transition duration-200"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Upload New Files */}
            <div className="col-span-full gap-4 grid grid-cols-1 sm:grid-cols-2">
              <div>
                <div className=" ">
                  <label className="block font-semibold mb-1 text-black">
                    Product Files
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => setNewFiles(Array.from(e.target.files))}
                    className="w-full text-sm text-gray-600 cursor-pointer bg-white border border-primary rounded focus:outline-none focus:ring-1 focus:ring-primary file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary/20 file:text-black hover:file:bg-primary/10 file:cursor-pointer"
                  />
                </div>
                <div>
                  <p className="font-semibold mb-1 mt-2 text-black">
                    Existing Product Files
                  </p>
                  {existingFiles.length === 0 && (
                    <p className="text-sm text-gray-500">No files uploaded</p>
                  )}
                  {existingFiles.map((file) => (
                    <div
                      key={file._id}
                      className="flex justify-between items-center mb-1 bg-primary/20 border border-primary rounded p-1 "
                    >
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-black underline truncate"
                      >
                        {file.fileName}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletedFileIds((prev) => [...prev, file._id]);
                          setExistingFiles((prev) =>
                            prev.filter((f) => f._id !== file._id)
                          );
                        }}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className=" ">
                  <label className="block font-semibold mb-1 text-black">
                    Printing Files
                  </label>
                  <input
                    type="file"
                    multiple
                    onChange={(e) =>
                      setNewPrintingFiles(Array.from(e.target.files))
                    }
                    className="w-full text-sm text-gray-600 cursor-pointer bg-white border border-primary rounded focus:outline-none focus:ring-1 focus:ring-primary file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-primary/20 file:text-black hover:file:bg-primary/10 file:cursor-pointer"
                  />
                </div>
                <div>
                  <p className="font-semibold mb-1 mt-2 text-black">
                    Existing Printing Files
                  </p>
                  {existingPrintingFiles.length === 0 && (
                    <p className="text-sm text-gray-500">No files uploaded</p>
                  )}
                  {existingPrintingFiles.map((file) => (
                    <div
                      key={file._id}
                      className="flex justify-between items-center bg-primary/20 border border-primary rounded p-1 "
                    >
                      <a
                        href={file.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-black underline truncate"
                      >
                        {file.fileName}
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setDeletedPrintingFiles((prev) => [
                            ...prev,
                            file._id,
                          ]);
                          setExistingPrintingFiles((prev) =>
                            prev.filter((f) => f._id !== file._id)
                          );
                        }}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col">
            <label className="font-medium">Description</label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Description"
              className="w-full p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
            />
          </div>

          <div className="flex-col">
            <div>
              <h2 className="font-semibold mb-1">Product Size</h2>
            </div>
            <div className="p-2 border border-primary rounded grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 ">
              <div className="flex flex-col">
                <label className="font-semibold mb-1">Height (Inch)</label>
                <input
                  type="number"
                  name="height"
                  placeholder="Height (Inch)"
                  value={form.height}
                  onChange={(e) => handleChange(e)}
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
                  onChange={(e) => handleChange(e)}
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
                  onChange={(e) => handleChange(e)}
                  className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
                />
              </div>
            </div>
          </div>

          <div>
            <p className="font-semibold mb-2">List of Consumed Components</p>
            <div className="flex flex-col gap-4">
              {form.materials.map((mat, index) => (
                <div
                  key={index}
                  className="border border-primary rounded p-3 flex flex-col gap-2"
                >
                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 ${
                      mat.category == "plastic" || mat.category == "non woven"
                        ? "md:grid-cols-8"
                        : "md:grid-cols-7"
                    } md:grid-cols-8 gap-3`}
                  >
                    <div className="flex flex-col md:col-span-2">
                      <label className="text-[12px] font-semibold mb-[2px] text-black">
                        Material{" "}
                        <span className="text-primary capitalize">
                          {mat.category ? `● ${mat.category}` : ""}
                        </span>
                      </label>
                      <Select
                        className="flex-grow"
                        value={
                          groupedOptions
                            .flatMap((g) => g.options)
                            .find((opt) => opt.value === mat.itemId) || null
                        }
                        onChange={(selected) => {
                          handleMaterialChange(
                            index,
                            "itemId",
                            selected?.value
                          );
                          handleMaterialChange(
                            index,
                            "sqInchRate",
                            selected?.sqInchRate
                          );
                          handleMaterialChange(
                            index,
                            "category",
                            selected?.category
                          );
                          handleMaterialChange(
                            index,
                            "baseQty",
                            selected?.baseQty
                          );
                          handleMaterialChange(
                            index,
                            "itemRate",
                            selected?.itemRate
                          );
                        }}
                        options={groupedOptions}
                        placeholder="Select RM or SFG"
                        isSearchable
                        styles={{
                          control: (base, state) => ({
                            ...base,
                            padding: "2px",
                            borderRadius: "6px",
                            borderColor: "var(--color-primary)",
                            boxShadow: state.isFocused
                              ? "0 0 0 1px var(--color-primary)"
                              : "none",
                            "&:hover": {
                              borderColor: "var(--color-primary)",
                            },
                          }),
                          // option: (base, state) => ({
                          //   ...base,
                          //   backgroundColor: state.isFocused ? "#f3e6c0" : "#fff",
                          //   color: "#292926",
                          // }),
                          menu: (base) => ({
                            ...base,
                            zIndex: 9999,
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: "#292926",
                          }),
                          placeholder: (base) => ({
                            ...base,
                            color: "#9e9e9e",
                          }),
                          groupHeading: (base) => ({
                            ...base,
                            color: "#292926",
                            fontWeight: "bold",
                          }),
                        }}
                        filterOption={(option, inputValue) => {
                          const label = option.label
                            .replace(/\s+/g, "")
                            .toLowerCase();
                          const input = inputValue
                            .replace(/\s+/g, "")
                            .toLowerCase();
                          return label.includes(input);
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
                        slider.includes(mat.category?.toLowerCase()) &&
                        (field === "height" || field === "width")
                      )
                        return null;

                      // if (
                      //   plastic.includes(
                      //     mat.category?.toLowerCase()
                      //   ) &&
                      //   field === "qty"
                      // ) {
                      //   return null; // hide qty
                      // }
                      if (
                        !plastic.includes(mat.category?.toLowerCase()) &&
                        field === "grams"
                      ) {
                        return null; // hide grams for others
                      }
                      // ✅ Add this new rule for zipper
                      if (
                        zipper.includes(mat.category?.toLowerCase()) &&
                        field === "height"
                      ) {
                        return null; // hide height only for zipper
                      }
                      if (
                        mat.category?.toLowerCase() === "ld cord" &&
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
                              : `${field} (Inch)`}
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
                            value={mat[field] || ""}
                            onChange={(e) =>
                              handleMaterialChange(index, field, e.target.value)
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                  <MaterialConsumptionOverride material={mat} categoryData={categoryData} onChange={(field, value) => handleMaterialChange(index, field, value)} />
                  <div className="mt-2 flex w-full justify-between">
                    <div className="flex gap-4 items-center">
                      {/* Cutting Type Dropdown */}
                      <select
                        className="border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition px-2 py-1 text-sm"
                        value={mat.cuttingType || ""}
                        onChange={(e) =>
                          handleMaterialChange(
                            index,
                            "cuttingType",
                            e.target.value
                          )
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
                          checked={mat.isPrint || false}
                          onChange={(e) =>
                            handleMaterialChange(
                              index,
                              "isPrint",
                              e.target.checked
                            )
                          }
                          className="rounded border-gray-300 accent-primary"
                        />
                        Print
                      </label>
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="checkbox"
                          checked={mat.isPasting || false}
                          onChange={(e) =>
                            handleMaterialChange(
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
                      onClick={() => removeMaterial(index)}
                    >
                      <FiTrash2 /> Remove
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addMaterial}
                className="bg-primary hover:bg-primary/80 text-secondary px-3 py-1 rounded flex items-center gap-1 mt-2 cursor-pointer w-fit text-sm"
              >
                <FiPlus /> Add RM/SFG
              </button>
            </div>
          </div>

          <div className="bg-primary w-full h-[1px] my-2"></div>

          {/* bottom fields */}
          <div className="sm:text-[12px] grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="flex flex-col">
              <label className="font-semibold mb-1">B2B (%)</label>
              <input
                type="number"
                name="B2B"
                placeholder="B2B"
                value={form.B2B}
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={handleChange}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(e)}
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
                onChange={(e) => handleChange(index, e)}
                className="p-2 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200 disabled:cursor-not-allowed"
              />
            </div>
          </div>

          <div
            className={`flex ${
              form.isSample ? "justify-between" : "justify-end"
            } gap-4 `}
          >
            {form.isSample ? (
              <button
                onClick={handleSkuChange}
                type="button"
                className="px-6 py-2 bg-primary cursor-pointer flex justify-center items-center hover:bg-primary/80 text-secondary font-semibold rounded"
              >
                Convert to FG
              </button>
            ) : (
              ""
            )}
            <div className="flex gap-4">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 bg-gray-300 cursor-pointer hover:bg-gray-400 text-secondary rounded"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2 bg-primary cursor-pointer flex justify-center items-center hover:bg-primary/80 text-secondary font-semibold rounded"
              >
                {loading ? (
                  <>
                    <span className="mr-2">Saving</span>
                    <BeatLoader size={5} color="#292926" />
                  </>
                ) : (
                  "Update"
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UpdateFgModal;
