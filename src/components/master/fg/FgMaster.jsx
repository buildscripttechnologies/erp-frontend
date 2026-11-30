import React, { useEffect, useState } from "react";
import axios from "../../../utils/axios";
import toast from "react-hot-toast";
import {
  FiEdit,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiDownload,
  FiX,
} from "react-icons/fi";
import Dashboard from "../../../pages/Dashboard";
import TableSkeleton from "../../TableSkeleton";
import Toggle from "react-toggle";
import PaginationControls from "../../PaginationControls";
import { FaFileDownload } from "react-icons/fa";
import ScrollLock from "../../ScrollLock";
import AttachmentsModal from "../../AttachmentsModal";
import UpdateFgModal from "./UpdateFgModal";
import AddFgModal from "./AddFgModal";

import { FaCircleArrowDown, FaCircleArrowUp } from "react-icons/fa6";
import AttachmentsModal2 from "../../AttachmentsModal2";
import { useAuth } from "../../../context/AuthContext";
import { debounce } from "lodash";

import { useRef } from "react";
import FgDetailSection from "./FgDetailSection";
import { exportFGToExcel, exportFGToPDF } from "../../../utils/exportData";
import { BeatLoader, PulseLoader } from "react-spinners";
import { TbRestore } from "react-icons/tb";
import { Tooltip } from "react-tooltip";
import MobileMasterCard from "../../MobileMasterCard.jsx";

const renderNestedMaterials = (
  materials,
  level = 1,
  parentIdx = "",
  expandedL2,
  expandedL3,
  toggleL2,
  toggleL3
) => {
  return materials.map((mat, idx) => {
    const currentKey = `${parentIdx}-${idx}`;
    const isExpandedL2 = expandedL2[currentKey];
    const isExpandedL3 = expandedL3[currentKey];

    // Map level number to label
    const levelLabel = `L${level}`;

    let border, text;
    if (level == 1 || level == "1") {
      border = `border-green-600`;
      text = `text-green-600`;
    } else if (level == 2 || level == "2") {
      border = `border-yellow-600`;
      text = `text-yellow-600`;
    } else if (level == 3 || level == "3") {
      border = `border-blue-600`;
      text = `text-blue-600`;
    }

    return (
      <React.Fragment key={`${mat.id}-${level}-${idx}`}>
        <tr
          className={`border-t ${border}  cursor-pointer hover:bg-gray-50 text-[11px] rounded-sm border-separate`}
          onClick={() => {
            if (level === 1) toggleL2(currentKey);
            else if (level === 2) toggleL3(currentKey);
          }}
        >
          <td
            className={`flex border-r ${border} rounded-bl-sm overflow-hidden`}
            style={{ paddingLeft: `${level * 21}px` }}
          >
            <span
              className={`${text} mr-2 font-bold pl-2 ${border} border-dashed border-l-2 `}
            >
              {levelLabel}
            </span>
            <div className="flex items-center gap-1 rounded-bl-sm">
              {mat.skuCode || "-"}
              {(mat.rm?.length > 0 || mat.sfg?.length > 0) && (
                <span className={`${text} text-[12px] overflow-auto`}>
                  {level === 1 &&
                    (expandedL2[currentKey] ? (
                      <FaCircleArrowUp />
                    ) : (
                      <FaCircleArrowDown />
                    ))}
                  {level === 2 &&
                    (expandedL3[currentKey] ? (
                      <FaCircleArrowUp />
                    ) : (
                      <FaCircleArrowDown />
                    ))}
                </span>
              )}
            </div>
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.itemName || "-"}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.description || "-"}
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.type || "-"}</td>
          <td className={`px-2 border-r ${border}`}>{mat.category || "-"}</td>
          <td className={`px-2 border-r ${border}`}>{mat.partName || "-"}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.stockUOM || mat.uom || "-"}
          </td>
          <td className={`px-2 border-r ${border}`}>
            {mat.qualityInspectionNeeded ? "Required" : "Not Required" || "-"}
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.location || "-"}</td>
          <td className={`px-2 border-r ${border}`}>{mat.height || "-"}</td>
          <td className={`px-2 border-r ${border}`}>{mat.width || "-"}</td>
          <td className={`px-2 border-r ${border}`}>{mat.qty || "-"}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.grams ? `${mat.grams / 1000} kg` : "N/A"}
          </td>
          <td className={`px-2 rounded-br-sm `}>
            {Number(mat.rate).toFixed(3) || "-"}
          </td>
        </tr>

        {level === 1 &&
          isExpandedL2 &&
          (mat.rm?.length > 0 || mat.sfg?.length > 0) && (
            <tr>
              <td colSpan="17" className="px-2 pb-2 rounded-sm">
                <div className=" border border-yellow-500 rounded-sm">
                  <table className="min-w-full text-[11px] text-left rounded-sm overflow-hidden">
                    <thead className="bg-yellow-100 rounded-sm">
                      <tr className="">
                        <th className="px-2 font-semibold  pl-18 rounded-tl-sm">
                          SKU Code
                        </th>
                        <th className="px-2 font-semibold min-w-[150px]">
                          Item Name
                        </th>
                        <th className="px-2 font-semibold min-w-[120px]">
                          Description
                        </th>
                        <th className="px-2 font-semibold">Type</th>
                        <th className="px-2 font-semibold">Category</th>
                        <th className="px-2 font-semibold">Part Name</th>
                        <th className="px-2 font-semibold">UOM</th>
                        <th className="px-2 font-semibold">Quality Insp.</th>
                        <th className="px-2 font-semibold">Location</th>
                        <th className="px-2 font-semibold">Height (Inch)</th>
                        <th className="px-2 font-semibold">Width (Inch)</th>
                        <th className="px-2 font-semibold">Qty</th>
                        <th className="px-2 font-semibold">Weight</th>
                        <th className="px-2 font-semibold rounded-tr-sm">
                          Rate (₹)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="rounded-sm">
                      {renderNestedMaterials(
                        mat.rm || [],
                        2,
                        currentKey,
                        expandedL2,
                        expandedL3,
                        toggleL2,
                        toggleL3
                      )}
                      {renderNestedMaterials(
                        mat.sfg || [],
                        2,
                        currentKey,
                        expandedL2,
                        expandedL3,
                        toggleL2,
                        toggleL3
                      )}
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          )}

        {level === 2 &&
          isExpandedL3 &&
          (mat.rm?.length > 0 || mat.sfg?.length > 0) && (
            <tr>
              <td colSpan="17" className="px-2 pb-2">
                <div className=" border border-blue-600 rounded">
                  <table className="min-w-full  text-left rounded-sm overflow-hidden">
                    <thead className="bg-blue-100 ">
                      <tr className="rounded-sm">
                        <th className="px-2 font-semibold  pl-23.5 rounded-tl-sm">
                          SKU Code
                        </th>
                        <th className="px-2 font-semibold min-w-[140px]">
                          Item Name
                        </th>
                        <th className="px-2 font-semibold min-w-[120px]">
                          Description
                        </th>
                        <th className="px-2 font-semibold">Type</th>
                        <th className="px-2 font-semibold">Category</th>
                        <th className="px-2 font-semibold">Part Name</th>
                        <th className="px-2 font-semibold">UOM</th>
                        <th className="px-2 font-semibold">Quality Insp.</th>
                        <th className="px-2 font-semibold">Location</th>
                        <th className="px-2 font-semibold">Height (Inch)</th>
                        <th className="px-2 font-semibold">Width (Inch)</th>
                        <th className="px-2 font-semibold">Qty</th>
                        <th className="px-2 font-semibold">Weight</th>
                        <th className="px-2 font-semibold rounded-tr-sm">
                          Rate (₹)
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {renderNestedMaterials(
                        mat.rm || [],
                        3,
                        currentKey,
                        expandedL2,
                        expandedL3,
                        toggleL2,
                        toggleL3
                      )}
                      {renderNestedMaterials(
                        mat.sfg || [],
                        3,
                        currentKey,
                        expandedL2,
                        expandedL3,
                        toggleL2,
                        toggleL3
                      )}
                    </tbody>
                  </table>
                </div>
              </td>
            </tr>
          )}
      </React.Fragment>
    );
  });
};

const FgMaster = ({ isOpen }) => {
  const { hasPermission } = useAuth();

  const [fgs, setFgs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [openAttachments, setOpenAttachments] = useState(null);
  const [expandedL1, setExpandedL1] = useState(null); // Only one FG open
  const [expandedL2, setExpandedL2] = useState({}); // Multiple SFGs per FG
  const [expandedL3, setExpandedL3] = useState({}); // Multiple SFGs per SFG
  const [showAddFG, setShowAddFG] = useState(false);
  const [editingFg, setEditingFg] = useState(null);
  const [expandedFgId, setExpandedFgId] = useState(null);

  const [exportScope, setExportScope] = useState("current");
  const [exportFormat, setExportFormat] = useState("excel");
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    limit: 10,
  });

  const [restore, setRestore] = useState(false);
  const [selected, setSelected] = useState([]);
  const [restoreId, setRestoreId] = useState();
  const [deleteId, setDeleteId] = useState();

  const hasMountedRef = useRef(false);

  ScrollLock(showAddFG == true || editingFg != null);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return; // skip first debounce on mount
    }

    const debouncedSearch = debounce(() => {
      if (restore) {
        fetchDeletedFGs(1);
      } else {
        fetchFGs(1);
      }
    }, 400); // 400ms delay

    debouncedSearch();

    return () => debouncedSearch.cancel(); // Cleanup on unmount/change
  }, [search]); // Re-run on search change

  const toogleAddFG = (prev) => {
    setShowAddFG(!prev);
  };

  const toggleL1 = (fgId) => {
    if (expandedL1 === fgId) {
      setExpandedL1(null);
      setExpandedL2({});
      setExpandedL3({});
    } else {
      setExpandedL1(fgId);
    }
  };

  const toggleL2 = (key) => {
    setExpandedL2((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const toggleL3 = (key) => {
    setExpandedL3((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const fetchFGs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/fgs/get-all?page=${page}&search=${search}&limit=${limit}`
      );
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      setFgs(res.data.data || []);
      setPagination({
        currentPage: res.data.currentPage,
        totalPages: res.data.totalPages,
        totalResults: res.data.totalResults,
        limit: res.data.limit,
      });
    } catch {
      toast.error("Failed to fetch SFGs");
    } finally {
      setLoading(false);
    }
  };
  const fetchDeletedFGs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/fgs/deleted?page=${page}&search=${search}&limit=${limit}`
      );
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      setFgs(res.data.data || []);
      setPagination({
        currentPage: res.data.currentPage,
        totalPages: res.data.totalPages,
        totalResults: res.data.totalResults,
        limit: res.data.limit,
      });
    } catch {
      toast.error("Failed to fetch SFGs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (restore) {
      fetchDeletedFGs(pagination.currentPage);
    } else {
      fetchFGs(pagination.currentPage);
    }
  }, [pagination.currentPage, pagination.limit, restore]);

  const goToPage = (page) => {
    if (page < 1 || page > pagination.totalPages) return;
    fetchFGs(page);
  };

  // const filteredFGs = fgs.filter((fg) => {
  //   const query = search.toLowerCase();
  //   return (
  //     fg.itemName?.toLowerCase().includes(query) ||
  //     fg.description?.toLowerCase().includes(query) ||
  //     fg.skuCode?.toLowerCase().includes(query) ||
  //     fg.hsnOrSac?.toLowerCase().includes(query) ||
  //     fg.type?.toLowerCase().includes(query) ||
  //     fg.basePrice == query ||
  //     fg.qualityInspection?.toLowerCase().includes(query) ||
  //     fg.location?.toLowerCase().includes(query) ||
  //     fg.gst?.toString().includes(query) ||
  //     fg.createdAt?.toLowerCase().includes(query)
  //   );
  // });

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "Active" ? "Inactive" : "Active";
    try {
      const res = await axios.patch(`/fgs/update/${id}`, {
        status: newStatus,
      });
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }

      if (res.data.status == 200) {
        toast.success(`FG status updated`);

        // ✅ Update local state without refetch
        setFgs((prev) =>
          prev.map((fg) => (fg.id === id ? { ...fg, status: newStatus } : fg))
        );
      } else {
        toast.error("Failed to update status");
      }
    } catch (err) {
      toast.error("Failed to update status");
    }
  };
  const handleToggleQualityInspection = async (id, currentValue) => {
    const newValue = !currentValue;

    try {
      const res = await axios.patch(`/fgs/update/${id}`, {
        qualityInspectionNeeded: newValue,
      });
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }

      if (res.status === 200) {
        toast.success("Quality Inspection status updated");

        // ✅ Optimistically update the item locally in state
        setFgs((prev) =>
          prev.map((fg) =>
            fg.id === id ? { ...fg, qualityInspectionNeeded: newValue } : fg
          )
        );
      } else {
        toast.error("Update failed");
      }
    } catch (err) {
      if (err.status == 403) {
        toast.error("You Dont Have Permissions For This");
      } else {
        toast.error("Failed to Update Q.I. Status");
      }
    }
  };

  const data = (data) => {
    return data.map((e) => ({
      skuCode: e.skuCode,
      itemName: e.itemName,
      description: e.description,

      hsnOrSac: e.hsnOrSac,

      location: e.location,

      gst: e.gst,
      height: e.height,
      width: e.width,
      depth: e.depth,
      rate: e.unitRate,

      files: e.files,
    }));
  };
  const toggleExportOptions = () => {
    setShowExportOptions((prev) => !prev);
  };

  const handleExport = async () => {
    try {
      setDownloading(true);

      let exportData = [];

      if (exportScope === "current" || exportScope === "filtered") {
        exportData = data(fgs);
        generateExportFile(exportData); // Synchronous export
        setDownloading(false);
      } else {
        // Export all: fetch full data from backend first
        const res = await axios.get("/fgs/get-all", {
          params: { limit: pagination.totalResults },
        });

        exportData = data(res.data.data);
        generateExportFile(exportData);
        setDownloading(false);
      }
    } catch (err) {
      console.error(err);
      toast.error("Failed to export data");
      setDownloading(false);
    }
  };

  const generateExportFile = (data) => {
    if (exportFormat === "excel") {
      exportFGToExcel(data);
    } else {
      exportFGToPDF(data);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this FG ?")) return;
    try {
      const res = await axios.delete(`/fgs/delete/${id}`);
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.status == 200) {
        toast.success("FG deleted successfully");
        fetchFGs(); // reload list
      } else {
        toast.error("Failed to delete FG");
      }
    } catch (err) {
      toast.error("Failed to delete FG");
    }
  };

  const handlePermanentDelete = async (id = "") => {
    if (!window.confirm("Are you sure you want to Delete Permanently?")) return;
    try {
      setDeleteId(id);
      let payload;
      if (id != "") {
        payload = { ids: [...selected, id] };
      } else {
        payload = { ids: [...selected] };
      }
      const res = await axios.post(`/fgs/permanent-delete/`, payload);
      if (res.status == 200) {
        toast.success("deleted successfully");
        fetchDeletedFGs(pagination.currentPage);
      } else {
        toast.error("Failed to delete");
      }
    } catch (err) {
      toast.error("Failed to delete");
    } finally {
      setDeleteId("");
      setSelected([]);
    }
  };
  const handleRestore = async (id = "") => {
    if (!window.confirm("Are you sure you want to Restore?")) return;
    try {
      setRestoreId(id);
      let payload;
      if (id != "") {
        payload = { ids: [...selected, id] };
      } else {
        payload = { ids: [...selected] };
      }
      const res = await axios.patch(`/fgs/restore`, payload);
      if (res.status == 200) {
        toast.success("Restore successfully");
        fetchDeletedFGs(pagination.currentPage);
      } else {
        toast.error("Failed to Restore");
      }
    } catch (err) {
      toast.error("Failed to Restore");
    } finally {
      setRestoreId("");
      setSelected([]);
    }
  };

  const handleSelect = (id) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selected.length === fgs.length) {
      setSelected([]);
    } else {
      setSelected(fgs.map((item) => item.id));
    }
  };

  return (
    <div className="relative p-3 max-w-[99vw] mx-auto overflow-x-hidden">
      <div className="flex fex-wrap gap-2 mb-4">
        <h2 className="text-xl sm:text-2xl font-bold ">
          Finished Goods (FG){" "}
          <span className="text-gray-500">({pagination.totalResults})</span>
        </h2>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setRestore((prev) => !prev);
              setPagination((prev) => ({ ...prev, currentPage: 1 }));
              setSelected([]);
            }}
            className="bg-primary text-secondary  px-2 font-semibold rounded cursor-pointer hover:bg-primary/80 "
          >
            {restore ? "Cancel" : "Restore"}
          </button>
          {restore ? (
            <>
              <button
                onClick={() => handleRestore()}
                className="bg-primary text-secondary px-2 font-semibold rounded cursor-pointer hover:bg-primary/80 "
              >
                Restore
              </button>
              <button
                onClick={() => handlePermanentDelete()}
                className="bg-primary text-secondary px-2 font-semibold rounded cursor-pointer hover:bg-primary/80 "
              >
                Delete
              </button>
            </>
          ) : (
            ""
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center justify-between mb-6">
        <div className="relative w-full sm:w-80">
          <FiSearch className="absolute left-3 top-2 text-primary" />
          <input
            type="text"
            placeholder="Search by SKU, Item Name, etc..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-1 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
          />
          {search && (
            <FiX
              className="absolute right-2 top-2 cursor-pointer text-gray-500 hover:text-primary transition"
              onClick={() => setSearch("")}
              title="Clear"
            />
          )}
        </div>
        <div className="flex gap-2 flex-wrap">
          {showExportOptions && (
            <div className="flex gap-2 items-center">
              <select
                value={exportScope}
                onChange={(e) => setExportScope(e.target.value)}
                className="border border-primary px-3 py-1.5 rounded text-sm text-black cursor-pointer"
              >
                <option value="current">This Page</option>
                <option value="filtered">Filtered Data</option>
                <option value="all">All Data</option>
              </select>

              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="border border-primary px-3 py-1.5 rounded text-sm text-black cursor-pointer"
              >
                <option value="excel">Excel</option>
                <option value="pdf">PDF</option>
              </select>

              <button
                disabled={downloading}
                onClick={handleExport}
                className="bg-primary hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded transition cursor-pointer"
              >
                {downloading ? (
                  <span className="flex justify-center items-center gap-1">
                    {/* Downloading */}
                    <BeatLoader size={4} color="#292926" />
                  </span>
                ) : (
                  "Download"
                )}
              </button>
            </div>
          )}
          <button
            onClick={toggleExportOptions}
            className="bg-primary cursor-pointer hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded flex justify-center items-center whitespace-nowrap transition"
          >
            <FiDownload className="mr-2" /> Export
          </button>
          {hasPermission("FG", "write") && (
            <button
              onClick={() => toogleAddFG(showAddFG)}
              className=" sm:w-auto justify-center bg-primary hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded flex items-center gap-2 transition duration-200 cursor-pointer"
            >
              <FiPlus /> Add FG
            </button>
          )}
        </div>
      </div>
      {showAddFG && (
        <AddFgModal
          onClose={() => toogleAddFG(showAddFG)}
          onAdded={() => (fetchFGs(), toogleAddFG(showAddFG))}
        />
      )}

      <div className="grid gap-3 md:hidden">
        {fgs.map((fg) => (
          <MobileMasterCard
            key={fg.id}
            title={fg.itemName}
            image={fg.files}
            subtitle={`${fg.skuCode || "No SKU"} · ${fg.description || "No description"}`}
            status={fg.status}
            selected={selected.includes(fg.id)}
            onSelect={restore ? () => handleSelect(fg.id) : undefined}
            expanded={expandedFgId === fg.id}
            onView={() =>
              setExpandedFgId(expandedFgId === fg.id ? null : fg.id)
            }
            fields={[
              { label: "Location", value: fg.location || "-" },
              { label: "UOM", value: fg.uom || "-" },
              { label: "Unit Rate", value: `₹${Number(fg.unitRate || 0).toFixed(3)}` },
              { label: "B2B Rate", value: `₹${Number(fg.unitB2BRate || 0).toFixed(3)}` },
            ]}
            onEdit={
              hasPermission("FG", "update") && !restore
                ? () => setEditingFg(fg)
                : undefined
            }
            onRestore={restore ? () => handleRestore(fg.id) : undefined}
            onDelete={
              hasPermission("FG", "delete")
                ? () =>
                    restore
                      ? handlePermanentDelete(fg.id)
                      : handleDelete(fg.id)
                : undefined
            }
          >
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-gray-500">HSN/SAC</dt><dd className="font-semibold">{fg.hsnOrSac || "-"}</dd></div>
              <div><dt className="text-gray-500">GST</dt><dd className="font-semibold">{fg.gst || 0}%</dd></div>
              <div><dt className="text-gray-500">Raw Materials</dt><dd className="font-semibold">{fg.rm?.length || 0}</dd></div>
              <div><dt className="text-gray-500">SFG Items</dt><dd className="font-semibold">{fg.sfg?.length || 0}</dd></div>
            </dl>
          </MobileMasterCard>
        ))}
      </div>

      <div className="relative hidden overflow-x-auto overflow-y-auto rounded border border-primary shadow-sm md:block">
        <div className={` ${isOpen ? `max-w-[40.8vw]` : `max-w-[98vw]`}`}>
          <table className={"text-[11px] whitespace-nowrap min-w-[100vw]"}>
            <thead className="bg-primary text-secondary text-left ">
              <tr>
                {restore && (
                  <th className="px-[8px] py-1">
                    <input
                      type="checkbox"
                      checked={selected.length === fgs.length}
                      onChange={toggleSelectAll}
                      className="accent-primary"
                    />
                  </th>
                )}
                <th className="px-[8px] py-1">#</th>
                <th className="px-[8px] ">Created At</th>
                <th className="px-[8px] ">Updated At</th>
                <th className="px-[8px] ">SKU Code</th>
                <th className="px-[8px] ">Item Name</th>
                <th className="px-[8px] ">Description</th>
                <th className="px-[8px] ">HSN/SAC</th>
                <th className="px-[8px] ">Quality Insp.</th>
                <th className="px-[8px] ">Location</th>
                <th className="px-[8px] ">GST</th>
                <th className="px-[8px] ">Type</th>
                <th className="px-[8px] ">UOM</th>
                <th className="px-[8px] ">Size</th>
                <th className="px-[8px] ">Rate (₹)</th>
                <th className="px-[8px] ">Status</th>
                <th className="px-[8px] ">Files</th>
                <th className="px-[8px] ">Created By</th>
                <th className="px-[8px] ">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton
                  rows={pagination.limit}
                  columns={restore ? Array(19).fill({}) : Array(18).fill({})}
                />
              ) : (
                <>
                  {fgs.map((fg, index) => (
                    <React.Fragment key={fg.id}>
                      <tr
                        onClick={() => {
                          toggleL1(fg.id);
                          setExpandedFgId(
                            expandedFgId === fg.id ? null : fg.id
                          ); // second function
                        }}
                        className="border-t border-primary hover:bg-gray-50 cursor-pointer "
                      >
                        {restore && (
                          <td className="px-[8px] border-r border-primary">
                            <input
                              type="checkbox"
                              name=""
                              id=""
                              className=" accent-primary "
                              checked={selected.includes(fg.id)}
                              onChange={() => handleSelect(fg.id)}
                            />
                          </td>
                        )}

                        <td className="px-[8px] border-r border-primary">
                          {Number(pagination.currentPage - 1) *
                            Number(pagination.limit) +
                            index +
                            1}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {new Date(fg.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {new Date(fg.updatedAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.skuCode}
                        </td>
                        <td className="px-[8px] border-r border-primary ">
                          {fg.itemName}
                        </td>
                        <td className="px-[8px] border-r border-primary ">
                          {fg.description || "-"}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.hsnOrSac || "-"}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          <Toggle
                            checked={fg.qualityInspectionNeeded}
                            onChange={() =>
                              handleToggleQualityInspection(
                                fg.id,
                                fg.qualityInspectionNeeded
                              )
                            }
                          />
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.location || "-"}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.gst}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.type}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.uom}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.height + " x " + fg.width + " x " + fg.depth}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {Number(fg.unitRate).toFixed(3)}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          <Toggle
                            checked={fg.status == "Active"}
                            onChange={() =>
                              handleToggleStatus(fg.id, fg.status)
                            }
                          />
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {Array.isArray(fg.files) && fg.files.length > 0 ? (
                            <button
                              onClick={() => setOpenAttachments(fg.files)}
                              className="cursor-pointer hover:text-primary hover:underline text-center items-center justify-center"
                            >
                              View
                            </button>
                          ) : (
                            "-"
                          )}

                          {openAttachments && (
                            <AttachmentsModal2
                              attachments={openAttachments}
                              onClose={() => setOpenAttachments(null)}
                            />
                          )}
                        </td>
                        <td className="px-[8px] border-r border-primary">
                          {fg.createdBy?.fullName || "-"}
                        </td>
                        <td className="px-[8px]  pt-2 text-sm flex gap-2 text-primary">
                          {restore ? (
                            ""
                          ) : (
                            <FaFileDownload className="cursor-pointer text-primary hover:text-green-600" />
                          )}
                          {hasPermission("FG", "update") && restore == false ? (
                            <FiEdit
                              className="cursor-pointer text-primary hover:text-blue-600"
                              onClick={() => setEditingFg(fg)}
                            />
                          ) : restoreId == fg.id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            <TbRestore
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Restore"
                              onClick={() => handleRestore(fg.id)}
                              className="hover:text-green-500 cursor-pointer"
                            />
                          )}
                          {hasPermission("FG", "delete") && restore == false ? (
                            deleteId == fg.id ? (
                              <PulseLoader size={4} color="#d8b76a" />
                            ) : (
                              <FiTrash2
                                className="cursor-pointer text-primary hover:text-red-600"
                                onClick={() => handleDelete(fg.id)}
                              />
                            )
                          ) : deleteId == fg.id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            <FiTrash2
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Permanent Delete"
                              onClick={() => handlePermanentDelete(fg.id)}
                              className="hover:text-red-500 cursor-pointer"
                            />
                          )}
                          <Tooltip
                            id="statusTip"
                            place="top"
                            style={{
                              backgroundColor: "#292926",
                              color: "white",
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                          />
                        </td>
                      </tr>
                      {expandedL1 == fg.id &&
                        (fg.rm.length !== 0 || fg.sfg.length !== 0) && (
                          <tr>
                            <td colSpan="100%" className="px-2">
                              <div className="border border-green-600 rounded overflow-x-auto mb-2 ">
                                <table className="min-w-full text-[11px] text-left rounded">
                                  <thead className="bg-green-100 rounded ">
                                    <tr className="">
                                      <th className="px-2 font-semibold  pl-13">
                                        SKU Code
                                      </th>
                                      <th className="px-2 font-semibold min-w-[160px]">
                                        Item Name
                                      </th>
                                      <th className="px-2 font-semibold min-w-[120px]">
                                        Description
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Type
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Category
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Part Name
                                      </th>
                                      <th className="px-2 font-semibold">
                                        UOM
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Quality Insp.
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Location
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Height (Inch)
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Width (Inch)
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Qty
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Weight
                                      </th>
                                      <th className="px-2 font-semibold">
                                        Rate (₹)
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {renderNestedMaterials(
                                      [...fg.rm, ...fg.sfg],
                                      1,
                                      fg.id,
                                      expandedL2,
                                      expandedL3,
                                      toggleL2,
                                      toggleL3
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      {expandedFgId == fg.id && (
                        <tr className="">
                          <td colSpan="100%">
                            <FgDetailSection fgData={fg} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                  {fgs.length === 0 && (
                    <tr>
                      <td
                        colSpan="16"
                        className="text-center py-3 text-gray-500"
                      >
                        No FGs found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingFg && (
        <UpdateFgModal
          fg={editingFg}
          onClose={() => setEditingFg(null)}
          onUpdated={() => {
            fetchFGs(pagination.currentPage);
            setEditingFg(null);
          }}
        />
      )}
      <PaginationControls
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        entriesPerPage={pagination.limit}
        totalResults={pagination.totalResults}
        onEntriesChange={(limit) => {
          setPagination((prev) => ({ ...prev, limit, currentPage: 1 }));
          
        }}
        onPageChange={(page) => {
          setPagination((prev) => ({ ...prev, currentPage: page }));
         
        }}
      />
    </div>
  );
};

export default FgMaster;
