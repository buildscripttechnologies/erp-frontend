import React, { useEffect, useState } from "react";
import axios from "../../../utils/axios";
import toast from "react-hot-toast";
import { FiEdit, FiTrash2, FiPlus, FiSearch, FiX } from "react-icons/fi";
import { FaCircleArrowDown, FaCircleArrowUp } from "react-icons/fa6";
import Dashboard from "../../../pages/Dashboard";
import TableSkeleton from "../../TableSkeleton";
import Toggle from "react-toggle";
import AddSfgModal from "./AddSfgModel";
import UpdateSfgModal from "./UpdateSFGModel";
import PaginationControls from "../../PaginationControls";
import { FaFileDownload } from "react-icons/fa";
import ScrollLock from "../../ScrollLock";
import AttachmentsModal from "../../AttachmentsModal";
import { Tooltip } from "react-tooltip";
import { generateBOM } from "../../../utils/generateBOMPdf";
import AttachmentsModal2 from "../../AttachmentsModal2";
import { useAuth } from "../../../context/AuthContext";

import { debounce } from "lodash";

import { useRef } from "react";
import SfgDetailsSection from "./SfgDetailsSection";
import { TbRestore } from "react-icons/tb";
import MobileMasterCard from "../../MobileMasterCard.jsx";
import { PulseLoader } from "react-spinners";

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

    // Map level number to label
    const levelLabel = `L${level}`;

    return (
      <React.Fragment key={`${mat.id}-${level}-${idx}`}>
        <tr
          className={`border-t ${border} cursor-pointer hover:bg-gray-50 hover:rounded-sm`}
          onClick={() => {
            if (level === 1) toggleL2(currentKey);
            else if (level === 2) toggleL3(currentKey);
          }}
        >
          <td
            className={`flex border-r ${border} rounded-bl-sm`}
            style={{ paddingLeft: `${level * 21}px` }}
          >
            <span
              className={`${text} mr-2 font-bold pl-2 ${border} border-dashed border-l-2`}
            >
              {levelLabel}
            </span>
            <div className="flex items-center gap-1 rounded-bl-sm">
              {mat.skuCode}
              {(mat.rm?.length > 0 || mat.sfg?.length > 0) && (
                <span className={`${text} text-[12px] rounded-bl-sm`}>
                  {level === 1 &&
                    (expandedL2[currentKey] ? (
                      <FaCircleArrowUp />
                    ) : (
                      <FaCircleArrowDown />
                    ))}
                  {/* {level === 2 &&
                    (expandedL3[currentKey] ? (
                      <FaCircleArrowUp />
                    ) : (
                      <FaCircleArrowDown />
                    ))} */}
                </span>
              )}
            </div>
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.itemName}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.description || "-"}
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.type}</td>
          <td className={`px-2 border-r ${border}`}>{mat.category}</td>
          <td className={`px-2 border-r ${border}`}>{mat.partName}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.stockUOM || mat.uom}
          </td>
          <td className={`px-2 border-r ${border}`}>
            {mat.qualityInspectionNeeded ? "Required" : "Not Required"}
          </td>
          <td className={`px-2 border-r ${border}`}>{mat.location}</td>
          <td className={`px-2 border-r ${border}`}>{mat.height}</td>
          <td className={`px-2 border-r ${border}`}>{mat.width}</td>

          <td className={`px-2 border-r ${border}`}>{mat.qty}</td>
          <td className={`px-2 border-r ${border}`}>
            {mat.grams ? `${mat.grams / 1000} kg` : "N/A"}
          </td>
          <td className={`px-2 rounded-br-sm `}>{mat.rate}</td>
        </tr>

        {level === 1 &&
          isExpandedL2 &&
          (mat.rm?.length > 0 || mat.sfg?.length > 0) && (
            <tr>
              <td colSpan="12" className="px-2 pb-2">
                <div className=" border border-yellow-500 rounded-sm">
                  <table className="w-full text-[11px] text-left rounded-sm overflow-hidden">
                    <thead className="bg-yellow-100 rounded-sm">
                      <tr className="">
                        <th className="px-2 font-semibold rounded-tl-sm pl-18">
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
                        <th className="px-2 font-semibold ">Qty</th>
                        <th className="px-2 font-semibold ">Weight</th>
                        <th className="px-2 font-semibold rounded-tr-sm">
                          Rate
                        </th>
                      </tr>
                    </thead>
                    <tbody>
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
              <td colSpan="12">
                <div className="mt-2 border border-primary rounded">
                  <table className="min-w-full text-sm text-left">
                    <thead className="bg-primary/20">
                      <tr className="">
                        <th className="px-2 font-semibold rounded-sm pl-18">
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
                        <th className="px-2 font-semibold">Rate</th>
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

const SfgMaster = ({ isOpen }) => {
  const { hasPermission } = useAuth();

  const [sfgs, setSfgs] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [openAttachments, setOpenAttachments] = useState(null);
  const [expandedL1, setExpandedL1] = useState(null);
  const [expandedL2, setExpandedL2] = useState({});
  const [expandedL3, setExpandedL3] = useState({});

  const [showAddSFG, setShowAddSFG] = useState(false);
  const [editingSfg, setEditingSfg] = useState(null);
  const [expandedSfgId, setExpandedSfgId] = useState(null);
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

  ScrollLock(showAddSFG == true || editingSfg != null);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return; // skip first debounce on mount
    }
    const debouncedSearch = debounce(() => {
      if (restore) {
        fetchDeletedSFGs(1);
      } else {
        fetchSFGs(1); // Always fetch from page 1 for new search
      }
    }, 400); // 400ms delay

    debouncedSearch();

    return () => debouncedSearch.cancel(); // Cleanup on unmount/change
  }, [search]); // Re-run on search change

  const toogleAddSFG = (prev) => {
    setShowAddSFG(!prev);
  };

  const fetchSFGs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/sfgs/get-all?page=${page}&search=${search}&limit=${limit}`
      );
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      setSfgs(res.data.data || []);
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
  const fetchDeletedSFGs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/sfgs/deleted?page=${page}&search=${search}&limit=${limit}`
      );
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      setSfgs(res.data.data || []);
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
      fetchDeletedSFGs(pagination.currentPage);
    } else {
      fetchSFGs(pagination.currentPage); // Always fetch from page 1 for new search
    }
  }, [pagination.currentPage, pagination.limit, restore]);

  const goToPage = (page) => {
    if (page < 1 || page > pagination.totalPages) return;
    fetchSFGs(page);
  };

  // const filteredSFGs = sfgs.filter((sfg) => {
  //   const query = search.toLowerCase();
  //   return (
  //     sfg.itemName?.toLowerCase().includes(query) ||
  //     sfg.description?.toLowerCase().includes(query) ||
  //     sfg.skuCode?.toLowerCase().includes(query) ||
  //     sfg.hsnOrSac?.toLowerCase().includes(query) ||
  //     sfg.type?.toLowerCase().includes(query) ||
  //     sfg.basePrice == query ||
  //     sfg.qualityInspection?.toLowerCase().includes(query) ||
  //     sfg.location?.toLowerCase().includes(query) ||
  //     sfg.gst?.toString().includes(query) ||
  //     sfg.createdAt?.toLowerCase().includes(query)
  //   );
  // });

  const toggleL1 = (sfgId) => {
    if (expandedL1 === sfgId) {
      setExpandedL1(null);
      setExpandedL2({});
      setExpandedL3({});
    } else {
      setExpandedL1(sfgId);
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

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "Active" ? "Inactive" : "Active";
    try {
      const res = await axios.patch(`/sfgs/update/${id}`, {
        status: newStatus,
      });
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }

      if (res.data.status == 200) {
        toast.success(`SFG status updated`);

        // ✅ Update local state without refetch
        setSfgs((prev) =>
          prev.map((sfg) =>
            sfg.id === id ? { ...sfg, status: newStatus } : sfg
          )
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
      const res = await axios.patch(`/sfgs/update/${id}`, {
        qualityInspectionNeeded: newValue,
      });
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.status === 200) {
        toast.success("Quality Inspection status updated");

        // ✅ Optimistically update the item locally in state
        setSfgs((prev) =>
          prev.map((sfg) =>
            sfg.id === id ? { ...sfg, qualityInspectionNeeded: newValue } : sfg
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

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this SFG ?")) return;
    try {
      const res = await axios.delete(`/sfgs/delete/${id}`);
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.status == 200) {
        toast.success("SFG deleted successfully");
        fetchSFGs();
      } else {
        toast.error("Failed to delete SFG");
      }
    } catch (err) {
      toast.error("Failed to delete SFG");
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
      const res = await axios.post(`/sfgs/permanent-delete/`, payload);
      if (res.status == 200) {
        toast.success("deleted successfully");
        fetchDeletedSFGs(pagination.currentPage);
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
      const res = await axios.patch(`/sfgs/restore`, payload);
      if (res.status == 200) {
        toast.success("Restore successfully");
        fetchDeletedSFGs(pagination.currentPage);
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
      prev.includes(id) ? prev.filter((locId) => locId !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selected.length === sfgs.length) {
      setSelected([]);
    } else {
      setSelected(sfgs.map((item) => item.id));
    }
  };

  return (
    <div className="p-3 max-w-[99vw] mx-auto overflow-x-hidden mt-4">
      <div className="flex fex-wrap gap-2 mb-4">
        <h2 className="text-xl sm:text-2xl font-bold">
          Semi Finished Goods (SFG){" "}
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
        {hasPermission("SFG", "update") && (
          <button
            onClick={() => toogleAddSFG(showAddSFG)}
            className="w-full sm:w-auto justify-center bg-primary hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded flex items-center gap-2 transition duration-200 cursor-pointer"
          >
            <FiPlus /> Add SFG
          </button>
        )}
      </div>
      {showAddSFG && (
        <AddSfgModal
          onClose={() => toogleAddSFG(showAddSFG)}
          onAdded={() => (fetchSFGs(), toogleAddSFG(showAddSFG))}
        />
      )}

      <div className="grid gap-3 md:hidden">
        {sfgs.map((sfg) => (
          <MobileMasterCard
            key={sfg.id}
            title={sfg.itemName}
            image={sfg.files}
            subtitle={`${sfg.skuCode || "No SKU"} · ${sfg.description || "No description"}`}
            status={sfg.status}
            selected={selected.includes(sfg.id)}
            onSelect={restore ? () => handleSelect(sfg.id) : undefined}
            expanded={expandedSfgId === sfg.id}
            onView={() =>
              setExpandedSfgId(expandedSfgId === sfg.id ? null : sfg.id)
            }
            fields={[
              { label: "Category", value: sfg.itemCategory || "-" },
              { label: "Location", value: sfg.location || "-" },
              { label: "UOM", value: sfg.uom || "-" },
              { label: "Base Price", value: `₹${Number(sfg.basePrice || 0).toFixed(3)}` },
            ]}
            onEdit={
              hasPermission("SFG", "update") && !restore
                ? () => setEditingSfg(sfg)
                : undefined
            }
            onRestore={restore ? () => handleRestore(sfg.id) : undefined}
            onDelete={
              hasPermission("SFG", "delete")
                ? () =>
                    restore
                      ? handlePermanentDelete(sfg.id)
                      : handleDelete(sfg.id)
                : undefined
            }
          >
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="text-gray-500">HSN/SAC</dt><dd className="font-semibold">{sfg.hsnOrSac || "-"}</dd></div>
              <div><dt className="text-gray-500">MOQ</dt><dd className="font-semibold">{sfg.moq || "-"}</dd></div>
              <div><dt className="text-gray-500">Raw Materials</dt><dd className="font-semibold">{sfg.rm?.length || 0}</dd></div>
              <div><dt className="text-gray-500">Nested SFG</dt><dd className="font-semibold">{sfg.sfg?.length || 0}</dd></div>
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
                      checked={selected.length === sfgs.length}
                      onChange={toggleSelectAll}
                      className="accent-primary"
                    />
                  </th>
                )}
                <th className="px-[8px] py-1">#</th>
                <th className="px-[8px] py-1">Created At</th>
                <th className="px-[8px] py-1">Updated At</th>
                <th className="px-[8px] py-1">SKU Code</th>
                <th className="px-[8px] py-1">Item Name</th>
                <th className="px-[8px] py-1">Item Category</th>
                <th className="px-[8px] py-1">Description</th>
                <th className="px-[8px] py-1">HSN/SAC</th>
                <th className="px-[8px] py-1">Quality Insp.</th>
                <th className="px-[8px] py-1">Location</th>
                <th className="px-[8px] py-1">BP</th>
                <th className="px-[8px] py-1">MOQ</th>
                <th className="px-[8px] py-1">Type</th>
                <th className="px-[8px] py-1">UOM</th>
                <th className="px-[8px] py-1">Status</th>
                <th className="px-[8px] py-1">Files</th>
                <th className="px-[8px] py-1">Created By</th>
                <th className="px-[8px] py-1">Actions</th>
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
                  {sfgs.map((sfg, index) => (
                    <React.Fragment key={sfg.id}>
                      <tr
                        onClick={() => {
                          toggleL1(sfg.id),
                            setExpandedSfgId(
                              expandedSfgId === sfg.id ? null : sfg.id
                            );
                        }}
                        className="border-t  border-primary hover:bg-gray-50 cursor-pointer "
                      >
                        {restore && (
                          <td className="px-[8px]  border-r border-r-primary">
                            <input
                              type="checkbox"
                              name=""
                              id=""
                              className=" accent-primary "
                              checked={selected.includes(sfg.id)}
                              onChange={() => handleSelect(sfg.id)}
                            />
                          </td>
                        )}
                        <td className="px-[8px]  border-r border-r-primary ">
                          {Number(pagination.currentPage - 1) *
                            Number(pagination.limit) +
                            index +
                            1}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {new Date(sfg.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {new Date(sfg.updatedAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.skuCode || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary ">
                          {sfg.itemName || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary ">
                          {sfg.itemCategory || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary  ">
                          {sfg.description || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.hsnOrSac || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          <Toggle
                            checked={sfg.qualityInspectionNeeded}
                            onChange={() =>
                              handleToggleQualityInspection(
                                sfg.id,
                                sfg.qualityInspectionNeeded
                              )
                            }
                          />
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.location || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.basePrice || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.moq || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.type || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.uom || "-"}
                        </td>
                        <td className="px-[8px]   border-r border-r-primary">
                          <Toggle
                            className=""
                            checked={sfg.status == "Active"}
                            onChange={() =>
                              handleToggleStatus(sfg.id, sfg.status)
                            }
                          />
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {Array.isArray(sfg.files) && sfg.files.length > 0 ? (
                            <button
                              onClick={() => setOpenAttachments(sfg.files)}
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
                        <td className="px-[8px]  border-r border-r-primary">
                          {sfg.createdBy?.fullName || "-"}
                        </td>
                        <td className="px-[8px] pt-2 text-sm flex gap-2 border-r border-r-primary/30 text-primary">
                          {!restore && (
                            <FaFileDownload
                              onClick={() => generateBOM(sfg)}
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Download"
                              className="cursor-pointer text-primary hover:text-green-600"
                            />
                          )}

                          {hasPermission("SFG", "update") &&
                          restore == false ? (
                            <FiEdit
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Edit"
                              className="cursor-pointer text-primary hover:text-blue-600"
                              onClick={() => setEditingSfg(sfg)}
                            />
                          ) : restoreId == sfg.id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            <TbRestore
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Restore"
                              onClick={() => handleRestore(sfg.id)}
                              className="hover:text-green-500 cursor-pointer"
                            />
                          )}
                          {hasPermission("SFG", "delete") &&
                          restore == false ? (
                            deleteId == sfg.id ? (
                              <PulseLoader size={4} color="#d8b76a" />
                            ) : (
                              <FiTrash2
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Delete"
                                className="cursor-pointer text-primary hover:text-red-600"
                                onClick={() => handleDelete(sfg.id)}
                              />
                            )
                          ) : deleteId == sfg.id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            <FiTrash2
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Permanent Delete"
                              onClick={() => handlePermanentDelete(sfg.id)}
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
                      {expandedL1 === sfg.id &&
                        (sfg.rm.length !== 0 || sfg.sfg.length !== 0) && (
                          <tr>
                            <td colSpan="100%" className="px-2 pb-2">
                              <div className="border border-green-600 rounded overflow-x-auto">
                                <table className="min-w-full text-[11px] text-left">
                                  <thead className=" bg-green-100">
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
                                        Rate
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {renderNestedMaterials(
                                      [...sfg.rm, ...sfg.sfg],
                                      1,
                                      sfg.id,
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
                      {expandedSfgId == sfg.id && (
                        <tr className="">
                          <td colSpan="100%">
                            <SfgDetailsSection sfgData={sfg} />
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                  {sfgs.length === 0 && (
                    <tr>
                      <td
                        colSpan="100%"
                        className="text-center text-gray-500 py-3"
                      >
                        No SFGs found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingSfg && (
        <UpdateSfgModal
          sfg={editingSfg}
          onClose={() => setEditingSfg(null)}
          onUpdated={() => {
            fetchSFGs(pagination.currentPage);
            setEditingSfg(null);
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
          // fetchSFGs(1, limit);
        }}
        onPageChange={(page) => {
          setPagination((prev) => ({ ...prev, currentPage: page }));
          // fetchSFGs(page, pagination.limit);
        }}
      />
    </div>
  );
};

export default SfgMaster;
