import React, { useEffect, useRef, useState } from "react";
import MobileMasterCard from "../MobileMasterCard.jsx";
import axios from "../../utils/axios";
import toast from "react-hot-toast";
import { FiEdit, FiTrash2, FiPlus, FiSearch, FiX } from "react-icons/fi";
import { FaCircleArrowDown, FaCircleArrowUp } from "react-icons/fa6";
import TableSkeleton from "../TableSkeleton";
import Toggle from "react-toggle";
// import AddSfgModal from "./AddSfgModel";
// import UpdateSfgModal from "./UpdateSFGModel";
import PaginationControls from "../PaginationControls";
import { FaFileDownload } from "react-icons/fa";
import ScrollLock from "../ScrollLock";
import AttachmentsModal from "../AttachmentsModal";
import { Tooltip } from "react-tooltip";
import { generateBOM } from "../../utils/generateBOMPdf";
import { debounce } from "lodash";
import AddPO from "./AddPO";
import UpdatePO from "./UpdatePO";
import { generateLPPO } from "./generateLPPO";
import { BeatLoader, ClipLoader, PulseLoader } from "react-spinners";
import POADetails from "./POADetails";
import { useAuth } from "../../context/AuthContext";
import { TbRestore } from "react-icons/tb";

const PurchaseOrder = ({ isOpen }) => {
  const [pos, setPos] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  // const [openAttachments, setOpenAttachments] = useState(null);
  const [editingPO, setEditingPO] = useState(null);
  const [expandedPOId, setExpandedPOId] = useState(null);
  const [showAddPO, setShowAddPO] = useState(false);
  const [downloading, setDownloading] = useState();
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    limit: 10,
  });

  const { hasPermission } = useAuth();

  const [companyDetails, setCompanyDetails] = useState();
  const [letterpadUrl, setLetterpadUrl] = useState();
  useEffect(() => {
    const fetchCompanyDetails = async () => {
      try {
        const res = await axios.get("/settings/company-details");

        setCompanyDetails(res.data || []);
      } catch {
        toast.error("Failed to fetch company details");
      }
    };
    fetchCompanyDetails();
  }, []);

  const [restore, setRestore] = useState(false);
  const [selected, setSelected] = useState([]);
  const [restoreId, setRestoreId] = useState();
  const [deleteId, setDeleteId] = useState();

  const hasMountedRef = useRef(false);
  ScrollLock(showAddPO == true || editingPO != null);

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return; // skip first debounce on mount
    }
    const debouncedSearch = debounce(() => {
      if (restore) {
        fetchDeletedPOs(1);
      } else {
        fetchPOs(1);
      }
    }, 400); // 400ms delay

    debouncedSearch();

    return () => debouncedSearch.cancel(); // Cleanup on unmount/change
  }, [search]); // Re-run on search change

  const toogleAddPO = (prev) => {
    setShowAddPO(!prev);
  };

  const fetchPOs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/pos/get-all?page=${page}&limit=${limit}&search=${search}`
      );
      setPos(res.data.data || []);
      setPagination({
        currentPage: res.data.currentPage,
        totalPages: res.data.totalPages,
        totalResults: res.data.totalResults,
        limit: res.data.limit,
      });
    } catch {
      toast.error("Failed to fetch POs");
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedPOs = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/pos/deleted?page=${page}&limit=${limit}&search=${search}`
      );
      setPos(res.data.data || []);
      setPagination({
        currentPage: res.data.currentPage,
        totalPages: res.data.totalPages,
        totalResults: res.data.totalResults,
        limit: res.data.limit,
      });
    } catch {
      toast.error("Failed to fetch POs");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (restore) {
      fetchDeletedPOs(pagination.currentPage);
    } else {
      fetchPOs(pagination.currentPage);
    }
  }, [pagination.currentPage, pagination.limit, restore]);

  useEffect(() => {
    const fetchLetterpad = async () => {
      try {
        const res = await axios.get("/settings/letterpad");
        const letterpadUrl = res.data.path; // e.g., http://localhost:5000/letterpad/
        if (letterpadUrl) {
          setLetterpadUrl(letterpadUrl);
        }
      } catch {
        toast.error("Failed to fetch letterpad");
      }
    };
    fetchLetterpad();
  }, []);

  const goToPage = (page) => {
    if (page < 1 || page > pagination.totalPages) return;
    fetchPOs(page);
  };

  const handleToggleStatus = async (id, currentStatus) => {
    const newStatus = currentStatus === "Active" ? "Inactive" : "Active";
    try {
      const res = await axios.patch(`/pos/update/${id}`, {
        status: newStatus,
      });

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

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this PO?")) return;
    try {
      let res = await axios.delete(`/pos/delete/${id}`);
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.data.status == 200) {
        toast.success("PO deleted");
        fetchPOs();
      }
    } catch {
      toast.error("Delete failed");
    }
  };
  const handleDownload = async (po) => {
    setDownloading(true);
    try {
      let p = await generateLPPO(po, letterpadUrl, companyDetails);
      const blob = p.blob;
      const url = window.URL.createObjectURL(blob);

      // Open in new tab for preview
      // window.open(url, "_blank");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${po.poNo || "PO"}.pdf`; // <-- custom filename here
      a.click();
      // Optionally, if you also want to allow download later:
      // const a = document.createElement("a");
      // a.href = url;
      // a.download = `${po.poNo} Details.pdf`;
      // document.body.appendChild(a);
      // a.click();
      // a.remove();

      // Don’t revoke immediately, or the preview tab will break
      // Instead, revoke after some delay
      setTimeout(() => window.URL.revokeObjectURL(url), 60 * 1000);
    } catch (error) {
      console.error("Download failed:", error);
    } finally {
      setDownloading(false);
    }
  };

  // Convert Date object or ISO string -> dd-MM-yy
  const formatDateForInput = (date) => {
    if (!date) return "";
    const d = new Date(date);
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = String(d.getFullYear()).slice(-2); // last 2 digits
    return `${day}-${month}-${year}`;
  };

  // Convert from input (dd-MM-yy) -> ISO (for saving in DB)
  const parseDateFromInput = (value) => {
    if (!value) return null;
    const [day, month, year] = value.split("-");
    return new Date(`20${year}-${month}-${day}`); // converts to yyyy-MM-dd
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
      const res = await axios.post(`/pos/permanent-delete/`, payload);
      if (res.status == 200) {
        toast.success("deleted successfully");
        fetchDeletedPOs(pagination.currentPage);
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
      const res = await axios.patch(`/pos/restore`, payload);
      if (res.status == 200) {
        toast.success("Restore successfully");
        fetchDeletedPOs(pagination.currentPage);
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
    if (selected.length === pos.length) {
      setSelected([]);
    } else {
      setSelected(pos.map((item) => item._id));
    }
  };

  return (
    <div className="p-3 max-w-[99vw] mx-auto overflow-x-hidden mt-4">
      <div className="flex fex-wrap gap-2 mb-4">
        <h2 className="text-xl sm:text-2xl font-bold ">
          Purchase Order{" "}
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
            placeholder="Search by Order No, Vendor Name"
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
        {hasPermission("Purchase Order", "write") && (
          <button
            onClick={() => toogleAddPO(showAddPO)}
            className="w-full sm:w-auto justify-center bg-primary hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded flex items-center gap-2 transition duration-200 cursor-pointer"
          >
            <FiPlus /> Create PO
          </button>
        )}
      </div>
      {showAddPO && (
        <AddPO
          onClose={() => toogleAddPO(showAddPO)}
          onAdded={() => (fetchPOs(), toogleAddPO(showAddPO))}
        />
      )}
      {editingPO && (
        <UpdatePO
          onClose={() => setEditingPO(null)}
          onUpdated={() => (fetchPOs(), setEditingPO(null))}
          po={editingPO}
        />
      )}

      <div className="grid gap-3 md:hidden">{pos.map((po) => <MobileMasterCard key={po._id} title={po.poNo} subtitle={po.vendor?.vendorName || "No vendor"} status={po.status} fields={[{label:"Amount",value:`₹${Number(po.totalAmount||0).toFixed(3)}`},{label:"With GST",value:`₹${Number(po.totalAmountWithGst||0).toFixed(3)}`},{label:"Email",value:po.emailSent?"Sent":"Not sent"}]} actions={po.status !== "rejected" && po.status !== "pending" ? [{label:"Download",onClick:()=>handleDownload(po)}] : []} onEdit={hasPermission("Purchase Order","update")&&!restore?()=>setEditingPO(po):undefined} onDelete={hasPermission("Purchase Order","delete")&&!restore?()=>handleDelete(po._id):undefined} />)}</div>
      <div className="relative hidden overflow-x-auto overflow-y-auto rounded border border-primary shadow-sm md:block">
        <div className={` ${isOpen ? `max-w-[40.8vw]` : `max-w-[98vw]`}`}>
          <table
            className={"text-[11px] whitespace-nowrap min-w-[100vw] capitalize"}
          >
            <thead className="bg-primary text-secondary text-left ">
              <tr>
                {restore && (
                  <th className="px-[8px] py-1">
                    <input
                      type="checkbox"
                      checked={selected.length === pos.length}
                      onChange={toggleSelectAll}
                      className="accent-primary"
                    />
                  </th>
                )}
                <th className="px-[8px] py-1">#</th>
                <th className="px-[8px] py-1">Created At</th>
                <th className="px-[8px] py-1 ">Date</th>
                <th className="px-[8px] py-1 ">Purchase Order No</th>
                <th className="px-[8px] py-1">Vendor Name</th>
                <th className="px-[8px] py-1 ">Amount (₹)</th>
                <th className="px-[8px] py-1 ">Amount + GST (₹)</th>
                <th className="px-[8px] py-1">Status</th>
                <th className="px-[8px] py-1">Email Status</th>
                <th className="px-[8px] py-1">Created By</th>
                <th className="px-[8px] py-1">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <TableSkeleton
                  rows={pagination.limit}
                  columns={restore ? Array(12).fill({}) : Array(11).fill({})}
                />
              ) : (
                <>
                  {pos.map((po, index) => (
                    <React.Fragment key={po._id}>
                      <tr
                        onClick={() =>
                          setExpandedPOId(
                            expandedPOId === po._id ? null : po._id
                          )
                        }
                        className="border-t  border-primary hover:bg-gray-50 cursor-pointer"
                      >
                        {restore && (
                          <td className="px-[8px] border-r border-primary">
                            <input
                              type="checkbox"
                              name=""
                              id=""
                              className=" accent-primary "
                              checked={selected.includes(po._id)}
                              onChange={() => handleSelect(po._id)}
                            />
                          </td>
                        )}

                        <td className="px-[8px] py-1  border-r border-r-primary ">
                          {Number(pagination.currentPage - 1) *
                            Number(pagination.limit) +
                            index +
                            1}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary ">
                          {new Date(po.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          })}
                        </td>

                        <td className="px-[8px]  border-r border-r-primary  ">
                          {new Date(po.date).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {po.poNo}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary ">
                          {po.vendor?.vendorName || "-"}
                        </td>

                        <td className="px-[8px]  border-r border-r-primary">
                          {po.totalAmount || "-"}
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {po.totalAmountWithGst || "-"}
                        </td>

                        <td
                          className={`px-[8px] font-bold border-r border-r-primary capitalize `}
                        >
                          <span
                            className={`${po.status === "pending"
                              ? "bg-yellow-200"
                              : po.status === "rejected"
                                ? "bg-red-200"
                                : po.status === "cancelled"
                                  ? "bg-gray-300"
                                  : po.status === "partially-approved"
                                    ? "bg-blue-200"
                                    : "bg-green-200"
                              } py-0.5 px-1 rounded`}

                          >
                            {po.status}
                          </span>
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          <span
                            className={`${po.emailSent == true
                              ? "bg-green-200 font-bold"
                              : ""
                              }  py-0.5 px-1 rounded`}
                          >
                            {po.emailSent ? "Email Sent" : "-"}
                          </span>
                        </td>
                        <td className="px-[8px]  border-r border-r-primary">
                          {po.createdBy?.fullName || "-"}
                        </td>
                        <td className="px-[8px] pt-1 text-sm flex gap-2 border-r border-r-primary/30">

                          {/* DOWNLOAD → only approved and partially-approved */}
                          {["approved", "partially-approved"].includes(po.status) &&
                            !restore && (
                              expandedPOId === po._id && downloading ? (
                                <BeatLoader size={4} color="#d8b76a" />
                              ) : (
                                <FaFileDownload
                                  onClick={() => handleDownload(po)}
                                  data-tooltip-id="statusTip"
                                  data-tooltip-content="Download"
                                  className="cursor-pointer text-primary hover:text-green-600"
                                />
                              )
                            )
                          }

                          {/* EDIT → only pending */}
                          {hasPermission("Purchase Order", "update") &&
                            po.status === "pending" &&
                            restore === false ? (
                            <FiEdit
                              data-tooltip-id="statusTip"
                              data-tooltip-content="Edit"
                              className="cursor-pointer text-primary hover:text-blue-600"
                              onClick={() => setEditingPO(po)}
                            />
                          ) : restoreId === po._id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            restore && (
                              <TbRestore
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Restore"
                                onClick={() => handleRestore(po._id)}
                                className="hover:text-green-500 text-primary cursor-pointer"
                              />
                            )
                          )}

                          {/* DELETE → only pending */}
                          {hasPermission("Purchase Order", "delete") &&
                            po.status === "pending" &&
                            restore === false ? (
                            deleteId === po._id ? (
                              <PulseLoader size={4} color="#d8b76a" />
                            ) : (
                              <FiTrash2
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Delete"
                                className="cursor-pointer text-primary hover:text-red-600"
                                onClick={() => handleDelete(po._id)}
                              />
                            )
                          ) : deleteId === po._id ? (
                            <PulseLoader size={4} color="#d8b76a" />
                          ) : (
                            restore && (
                              <FiTrash2
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Permanent Delete"
                                onClick={() => handlePermanentDelete(po._id)}
                                className="hover:text-red-500 text-primary cursor-pointer"
                              />
                            )
                          )}

                          <Tooltip
                            id="statusTip"
                            place="top"
                            style={{
                              backgroundColor: "black",
                              color: "white",
                              fontSize: "12px",
                              fontWeight: "bold",
                            }}
                          />

                        </td>

                      </tr>
                      {expandedPOId === po._id && (
                        <>
                          <tr className="">
                            <td colSpan="100%">
                              <POADetails PO={po} />
                            </td>
                          </tr>
                          <tr>
                            <td
                              colSpan={7}
                              className="pl-4 pb-2 text-red-600 font-semibold"
                            >
                              {po.status == "rejected" && (
                                <p className="text-sm ">
                                  Rejection Reason:{" "}
                                  {po.items[0].rejectionReason || ""}
                                </p>
                              )}
                            </td>
                          </tr>
                        </>
                      )}
                    </React.Fragment>
                  ))}
                  {pos.length === 0 && (
                    <tr className="">
                      <td
                        colSpan="14"
                        className="text-center py-4 text-gray-500"
                      >
                        No Purchase Order found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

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

export default PurchaseOrder;
