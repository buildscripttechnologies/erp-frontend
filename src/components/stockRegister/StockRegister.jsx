// import React, { useEffect, useState } from "react";
// import axios from "../../utils/axios";
// import toast from "react-hot-toast";
// import {
//   FiEdit,
//   FiTrash2,
//   FiPlus,
//   FiSearch,
//   FiDownload,
//   FiX,
// } from "react-icons/fi";

// // import EditstockModal from "./EditstockModal";
// import TableSkeleton from "../TableSkeleton";
// import ScrollLock from "../ScrollLock";
// import Toggle from "react-toggle";
// import PaginationControls from "../PaginationControls";
// import { Tooltip } from "react-tooltip";
// import { useAuth } from "../../context/AuthContext";
// import { debounce } from "lodash";
// import { FaBarcode } from "react-icons/fa";

// import { useRef } from "react";
// import { ClipLoader } from "react-spinners";
// import { exportStockToPDF, exportToExcel } from "../../utils/exportData";
// import { TbTransfer } from "react-icons/tb";
// import StockTransfer from "./StockTransfer";

// const StockRegister = () => {
//   const { hasPermission } = useAuth();
//   const [stocks, setstocks] = useState([]);
//   const [formOpen, setFormOpen] = useState(false);
//   const [editstock, setEditstock] = useState(null);
//   const [search, setSearch] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [pagination, setPagination] = useState({
//     currentPage: 1,
//     totalPages: 1,
//     totalResults: 0,
//     limit: 10,
//   });
//   const [overallTotalAmount, setOverallTotalAmount] = useState();
//   const [expandedStockId, setExpandedStockId] = useState(null);
//   const [filters, setFilters] = useState({
//     type: "",
//     uom: "",
//     fromDate: "",
//     toDate: "",
//   });

//   const handleResetFilters = () => {
//     setFilters({
//       type: "",
//       uom: "",
//       fromDate: "",
//       toDate: "",
//     });
//     // call API without filters
//   };

//   useEffect(() => {
//     fetchstocks();
//   }, [filters]);

//   const [selectedStock, setSelectedStock] = useState(null);
//   const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
//   const [showModal, setShowModal] = useState(false);
//   const [downloading, setDownloading] = useState(false);
//   const [uoms, setUoms] = useState([]);
//   const [showExportOptions, setShowExportOptions] = useState(false);
//   const [exportScope, setExportScope] = useState("current");
//   const [exportFormat, setExportFormat] = useState("excel");
//   const hasMountedRef = useRef(false);

//   const [openTransferModal, setOpenTransferModal] = useState(false);

//   const [selectedItem, setSelectedItem] = useState(null);

//   const handleViewBarcodes = (stock) => {
//     setSelectedStock(stock); // this should include barcode list
//     setBarcodeModalOpen(true);
//   };

//   ScrollLock(
//     formOpen ||
//       editstock != null ||
//       barcodeModalOpen ||
//       selectedStock != null ||
//       showModal
//   );

//   useEffect(() => {
//     if (!hasMountedRef.current) {
//       hasMountedRef.current = true;
//       return; // skip first debounce on mount
//     }
//     const debouncedSearch = debounce(() => {
//       fetchstocks(1); // Always fetch from page 1 for new search
//     }, 400); // 400ms delay

//     debouncedSearch();

//     return () => debouncedSearch.cancel(); // Cleanup on unmount/change
//   }, [search]); // Re-run on search change

//   const fetchstocks = async (page = 1, limit = pagination.limit) => {
//     setLoading(true);
//     try {
//       const queryParams = new URLSearchParams({
//         page,
//         limit,
//         search,
//         status: "all",
//         type: filters.type,
//         uom: filters.uom,
//         fromDate: filters.fromDate,
//         toDate: filters.toDate,
//       });

//       const res = await axios.get(
//         `/stocks/get-all-merged?${queryParams.toString()}`
//       );
//       console.log("stock res", res.data);

//       if (res.data.status == 403) {
//         toast.error(res.data.message);
//         return;
//       }
//       if (res.data.status == 200) {
//         setOverallTotalAmount(res.data.overallTotalAmount || "");
//         setstocks(res.data.data || []);
//         setPagination({
//           currentPage: res.data.currentPage,
//           totalPages: res.data.totalPages,
//           totalResults: res.data.totalResults,
//           limit: res.data.limit,
//         });
//       }
//     } catch {
//       toast.error("Failed to fetch stocks");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     fetchstocks();
//   }, []);

//   const handleDelete = async (id) => {
//     if (!window.confirm("Are you sure you want to delete this stock?")) return;
//     try {
//       let res = await axios.delete(`/stocks/delete/${id}`);
//       if (res.data.status == 403) {
//         toast.error(res.data.message);
//         return;
//       }
//       if (res.data.status == 200) {
//         toast.success("stock deleted");
//         fetchstocks();
//       }
//     } catch {
//       toast.error("Delete failed");
//     }
//   };

//   const goToPage = (page) => {
//     if (page < 1 || page > pagination.totalPages) return;
//     fetchstocks(page);
//   };

//   useEffect(() => {
//     fetchstocks(1);
//     fetchUoms();
//   }, []);

//   const fetchUoms = async () => {
//     try {
//       const res = await axios.get("/uoms/all-uoms");
//       setUoms(res.data.data || []);
//     } catch {
//       toast.error("Failed to load UOMs");
//     }
//   };

//   const data = (data) => {
//     return data.map((e) => ({
//       skuCode: e.skuCode || "",
//       itemName: e.itemName || "",
//       description: e.description || "",
//       stockUOM: e.stockUOM?.unitName || "",
//       stockQty: e.stockQty || 0,
//       availableQty: e.availableQty || 0,
//       damagedQty: e.damagedQty || 0,
//       moq: e.moq || 0,
//       amount: e.amount || 0,
//     }));
//   };

//   const handleExport = async () => {
//     try {
//       setDownloading(true);

//       let exportData = [];

//       if (exportScope === "current" || exportScope === "filtered") {
//         exportData = data(stocks);
//         generateExportFile(exportData); // Synchronous export
//         setDownloading(false);
//       } else {
//         // Export all: fetch full data from backend first
//         const res = await axios.get("/stocks/get-all-merged", {
//           params: { limit: pagination.totalResults },
//         });

//         exportData = data(res.data.data);
//         generateExportFile(exportData);
//         setDownloading(false);
//       }
//     } catch (err) {
//       console.error(err);
//       toast.error("Failed to export data");
//       setDownloading(false);
//     }
//   };

//   const generateExportFile = (data) => {
//     if (exportFormat === "excel") {
//       exportToExcel(data, "Stock");
//     } else {
//       exportStockToPDF(data);
//     }
//   };
//   const toggleExportOptions = () => {
//     setShowExportOptions((prev) => !prev);
//   };

//   return (
//     <div className="relative p-2 mt-4 md:px-4 max-w-[99vw] mx-auto overflow-x-hidden">
//       <h2 className="text-xl sm:text-2xl font-bold mb-4">
//         Stock <span className="text-gray-500">({pagination.totalResults})</span>
//       </h2>

//       <div className="flex flex-wrap gap-4 items-stretch sm:items-center justify-between mb-6">
//         <div className="relative w-full sm:w-80">
//           <FiSearch className="absolute left-2 top-2 text-primary" />
//           <input
//             type="text"
//             placeholder="Search Stock"
//             value={search}
//             onChange={(e) => setSearch(e.target.value)}
//             className="w-full pl-10 pr-4 py-1 border border-primary rounded focus:border-2 focus:border-primary focus:outline-none transition duration-200"
//           />{" "}
//           {search && (
//             <FiX
//               className="absolute right-2 top-2 cursor-pointer text-gray-500 hover:text-primary transition"
//               onClick={() => setSearch("")}
//               title="Clear"
//             />
//           )}
//         </div>
//         <div className="flex flex-wrap gap-4 items-center ">
//           <select
//             value={filters.type}
//             onChange={(e) => setFilters({ ...filters, type: e.target.value })}
//             className="border border-primary rounded px-2 py-1.5 text-sm"
//           >
//             <option value="">All Types</option>
//             <option value="RM">RM</option>
//             <option value="SFG">SFG</option>
//             <option value="FG">FG</option>
//           </select>
//           <select
//             value={filters.uom}
//             onChange={(e) => setFilters({ ...filters, uom: e.target.value })}
//             className="border border-primary rounded px-2 py-1.5 text-sm"
//           >
//             <option value="">All UOM</option>
//             {uoms.map((u) => (
//               <option key={u._id} value={u.unitName}>
//                 {u.unitName}
//               </option>
//             ))}
//           </select>
//           <div>
//             <label htmlFor="From Date">From : </label>
//             <input
//               type="date"
//               value={filters.fromDate}
//               onChange={(e) =>
//                 setFilters({ ...filters, fromDate: e.target.value })
//               }
//               className="border border-primary rounded px-2 py-1.5 text-sm"
//             />
//           </div>
//           <div>
//             <label htmlFor="To Date">To : </label>
//             <input
//               type="date"
//               value={filters.toDate}
//               onChange={(e) =>
//                 setFilters({ ...filters, toDate: e.target.value })
//               }
//               className="border border-primary rounded px-2 py-1.5 text-sm"
//             />
//           </div>
//           {/* <button
//             disabled={
//               filters.type == "" &&
//               filters.fromDate == "" &&
//               filters.toDate == "" &&
//               filters.uom == ""
//             }
//             onClick={() => fetchstocks(1)}
//             className="bg-primary hover:bg-[#b38a37] disabled:hover:bg-primary/50 disabled:bg-primary/50 disabled:cursor-not-allowed text-[#292926] font-semibold px-4 py-1.5 rounded transition duration-200 cursor-pointer"
//           >
//             Apply Filters
//           </button> */}
//           <button
//             disabled={
//               filters.type == "" &&
//               filters.fromDate == "" &&
//               filters.toDate == "" &&
//               filters.uom == ""
//             }
//             onClick={handleResetFilters}
//             className="bg-primary hover:bg-[#b38a37] disabled:hover:bg-primary/50 disabled:bg-primary/50 disabled:cursor-not-allowed text-[#292926] font-semibold px-4 py-1.5 rounded transition duration-200 cursor-pointer"
//           >
//             Reset Filters
//           </button>{" "}
//           {showExportOptions && (
//             <div className="flex gap-2 items-center">
//               <select
//                 value={exportScope}
//                 onChange={(e) => setExportScope(e.target.value)}
//                 className="border border-primary px-3 py-1.5 rounded text-sm text-black cursor-pointer"
//               >
//                 <option value="current">This Page</option>
//                 <option value="filtered">Filtered Data</option>
//                 <option value="all">All Data</option>
//               </select>

//               <select
//                 value={exportFormat}
//                 onChange={(e) => setExportFormat(e.target.value)}
//                 className="border border-primary px-3 py-1.5 rounded text-sm text-black cursor-pointer"
//               >
//                 <option value="excel">Excel</option>
//                 <option value="pdf">PDF</option>
//               </select>

//               <button
//                 disabled={downloading}
//                 onClick={handleExport}
//                 className="bg-primary hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded transition cursor-pointer"
//               >
//                 {downloading ? (
//                   <span className="flex justify-center items-center gap-1">
//                     {/* Downloading */}
//                     <BeatLoader size={4} color="#292926" />
//                   </span>
//                 ) : (
//                   "Download"
//                 )}
//               </button>
//             </div>
//           )}
//           <button
//             onClick={toggleExportOptions}
//             className="bg-primary cursor-pointer hover:bg-primary/80 text-secondary font-semibold px-4 py-1.5 rounded flex justify-center items-center whitespace-nowrap transition"
//           >
//             <FiDownload className="mr-2" /> Export
//           </button>
//         </div>
//       </div>

//       {formOpen && (
//         <AddStockModal
//           onClose={() => setFormOpen(false)}
//           onAdded={fetchstocks}
//         />
//       )}
//       <div className="flex justify-end">
//         <p className="text-red-600 font-bold text-sm">
//           {overallTotalAmount ? `TotalAmount : ₹${overallTotalAmount}` : ""}
//         </p>
//       </div>
//       <div className="overflow-x-auto rounded border border-primary shadow-sm">
//         <table className="min-w-full text-[11px] ">
//           <thead className="bg-primary  text-[#292926] text-left whitespace-nowrap">
//             <tr>
//               <th className="px-2 py-1.5 ">#</th>
//               <th className="px-2 py-1.5 ">Type</th>
//               {/* <th className="px-2 py-1.5 ">Image</th> */}
//               <th className="px-2 py-1.5 ">Sku Code</th>
//               <th className="px-2 py-1.5 ">Item Name</th>
//               <th className="px-2 py-1.5 ">Description</th>
//               <th className="px-2 py-1.5 ">Stock UOM</th>
//               <th className="px-2 py-1.5 ">Stock Qty</th>
//               <th className="px-2 py-1.5 ">Available Qty</th>
//               <th className="px-2 py-1.5 ">Damaged Qty</th>
//               <th className="px-2 py-1.5 ">MOQ</th>
//               {/* <th className="px-2 py-1.5 ">Base Rate</th> */}
//               <th className="px-2 py-1.5 ">GST (%)</th>
//               <th className="px-2 py-1.5 ">Rate</th>
//               <th className="px-2 py-1.5 ">Net Amount</th>
//               <th className="px-2 py-1.5 ">GST Amount</th>
//               <th className="px-2 py-1.5 ">Total Amount</th>
//               <th className="px-2 py-1.5 ">Transfer</th>
//             </tr>
//           </thead>
//           <tbody>
//             {loading ? (
//               <TableSkeleton
//                 rows={pagination.limit}
//                 columns={Array(15).fill({})}
//               />
//             ) : (
//               <>
//                 {stocks.map((stock, index) => (
//                   <React.Fragment key={stock._id}>
//                     <tr
//                       key={stock._id}
//                       onClick={() =>
//                         setExpandedStockId(
//                           expandedStockId === stock._id ? null : stock._id
//                         )
//                       }
//                       className="border-t text-[11px] border-primary hover:bg-gray-50 whitespace-nowrap"
//                     >
//                       <td className="px-2 py-1 border-r border-primary">
//                         {Number(pagination.currentPage - 1) *
//                           Number(pagination.limit) +
//                           index +
//                           1}
//                       </td>

//                       <td className="px-2  border-r border-primary">
//                         {stock.type || "-"}
//                       </td>
//                       {/* <td className="px-2 py-1 border-r border-primary">
//                         {stock?.attachments?.[0]?.fileUrl ? (
//                           <img
//                             src={stock?.attachments?.[0]?.fileUrl}
//                             alt={stock?.itemName}
//                             className="w-20 h-20 object-contain rounded"
//                           />
//                         ) : (
//                           <div className=" flex items-center justify-center">
//                             -
//                           </div>
//                         )}
//                       </td> */}
//                       <td className="px-2  border-r border-primary">
//                         {stock.skuCode}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.itemName}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.description || "-"}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.stockUOM?.unitName || "-"}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.stockQty?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.availableQty?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.damagedQty.toFixed(3) || 0}
//                       </td>

//                       <td className="px-2  border-r border-primary ">
//                         {stock.moq || 0}
//                       </td>
//                       {/* <td className="px-2  border-r border-primary  ">
//                       {stock.baseRate?.toFixed(3) || 0}
//                     </td> */}
//                       <td className="px-2  border-r border-primary  ">
//                         {stock.gst?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2   border-r border-primary ">
//                         {stock.rate?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2   border-r border-primary ">
//                         {stock.baseAmount?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2   border-r border-primary ">
//                         {stock.gstAmount?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2  border-r border-primary">
//                         {stock.totalAmount?.toFixed(3) || 0}
//                       </td>
//                       <td className="px-2 ">
//                         <TbTransfer
//                           className="text-primary hover:text-blue-500 text-base cursor-pointer"
//                           onClick={() => {
//                             setSelectedItem(stock); // set the row item you clicked
//                             setOpenTransferModal(true);
//                           }}
//                         />
//                       </td>
//                     </tr>
//                     {expandedStockId === stock._id && (
//                       <tr className="border-t border-primary">
//                         <td colSpan="100%" className="px-4 py-2 ">
//                           {stock?.attachments?.[0]?.fileUrl ? (
//                             <img
//                               src={stock?.attachments?.[0]?.fileUrl}
//                               alt={stock?.itemName}
//                               className="w-30 h-30 object-contain pl-5 rounded"
//                             />
//                           ) : (
//                             <div className=" flex items-center justify-center">
//                               No Image Available
//                             </div>
//                           )}
//                         </td>
//                       </tr>
//                     )}
//                   </React.Fragment>
//                 ))}
//                 {stocks.length === 0 && (
//                   <tr>
//                     <td
//                       colSpan="100%"
//                       className="text-center py-4 text-gray-500"
//                     >
//                       No stocks found.
//                     </td>
//                   </tr>
//                 )}
//               </>
//             )}
//           </tbody>
//         </table>
//       </div>

//       {/* {barcodeModalOpen && selectedStock && (
//         <LabelPrint
//           stock={selectedStock}
//           onClose={() => setBarcodeModalOpen(false)}
//         />
//       )} */}

//       {openTransferModal && selectedItem && (
//         <StockTransfer
//           item={selectedItem}
//           onTransfer={() => {
//             fetchstocks();
//             setOpenTransferModal(false);
//           }}
//           onClose={() => setOpenTransferModal(false)}
//         />
//       )}

//       <PaginationControls
//         currentPage={pagination.currentPage}
//         totalPages={pagination.totalPages}
//         entriesPerPage={pagination.limit}
//         totalResults={pagination.totalResults}
//         onEntriesChange={(limit) => {
//           setPagination((prev) => ({ ...prev, limit, currentPage: 1 }));
//           fetchstocks(1, limit);
//         }}
//         onPageChange={(page) => {
//           setPagination((prev) => ({ ...prev, currentPage: page }));
//           fetchstocks(page, pagination.limit);
//         }}
//       />
//     </div>
//   );
// };

// export default StockRegister;
import React, { useEffect, useState } from "react";
import axios from "../../utils/axios";
import toast from "react-hot-toast";
import {
  FiEdit,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiDownload,
  FiX,
} from "react-icons/fi";

// import EditstockModal from "./EditstockModal";
import TableSkeleton from "../TableSkeleton";
import ScrollLock from "../ScrollLock";
import Toggle from "react-toggle";
import PaginationControls from "../PaginationControls";
import { Tooltip } from "react-tooltip";
import { useAuth } from "../../context/AuthContext";
import { debounce } from "lodash";
import { FaBarcode } from "react-icons/fa";

import { useRef } from "react";
import { BeatLoader } from "react-spinners";
import { exportStockToPDF, exportToExcel } from "../../utils/exportData";

import { TbTransfer } from "react-icons/tb";
import StockTransfer from "./StockTransfer";
import MobileMasterCard from "../MobileMasterCard.jsx";

const StockRegister = () => {
  const { hasPermission } = useAuth();
  const [stocks, setstocks] = useState([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editstock, setEditstock] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalResults: 0,
    limit: 10,
  });
  const [overallInventoryValue, setOverallTotalAmount] = useState();
  const [expandedStockId, setExpandedStockId] = useState(null);
  const [filters, setFilters] = useState({
    type: "",
    uom: "",
    fromDate: "",
    toDate: "",
  });

  const handleResetFilters = () => {
    setFilters({
      type: "",
      uom: "",
      fromDate: "",
      toDate: "",
    });
    // call API without filters
  };

  useEffect(() => {
    fetchstocks();
  }, [filters]);

  console.log("Stocks:", stocks);

  const [selectedStock, setSelectedStock] = useState(null);
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uoms, setUoms] = useState([]);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [exportScope, setExportScope] = useState("current");
  const [exportFormat, setExportFormat] = useState("excel");

  const hasMountedRef = useRef(false);

  const [openTransferModal, setOpenTransferModal] = useState(false);

  const [selectedItem, setSelectedItem] = useState(null);

  const handleViewBarcodes = (stock) => {
    setSelectedStock(stock); // this should include barcode list
    setBarcodeModalOpen(true);
  };
  const toggleExportOptions = () => {
    setShowExportOptions((prev) => !prev);
  };
  ScrollLock(
    formOpen ||
    editstock != null ||
    barcodeModalOpen ||
    selectedStock != null ||
    showModal
  );

  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return; // skip first debounce on mount
    }
    const debouncedSearch = debounce(() => {
      fetchstocks(1); // Always fetch from page 1 for new search
    }, 400); // 400ms delay

    debouncedSearch();

    return () => debouncedSearch.cancel(); // Cleanup on unmount/change
  }, [search]); // Re-run on search change

  const fetchstocks = async (page = 1, limit = pagination.limit) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page,
        limit,
        search,
        status: "all",
        type: filters.type,
        uom: filters.uom,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
      });

      const res = await axios.get(
        `/stocks/get-all-merged?${queryParams.toString()}`
      );
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.data.status == 200) {
        setOverallTotalAmount(res.data.overallInventoryValue || "");
        setstocks(res.data.data || []);
        setPagination({
          currentPage: res.data.currentPage,
          totalPages: res.data.totalPages,
          totalResults: res.data.totalResults,
          limit: res.data.limit,
        });
      }
    } catch {
      toast.error("Failed to fetch stocks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchstocks();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this stock?")) return;
    try {
      let res = await axios.delete(`/stocks/delete/${id}`);
      if (res.data.status == 403) {
        toast.error(res.data.message);
        return;
      }
      if (res.data.status == 200) {
        toast.success("stock deleted");
        fetchstocks();
      }
    } catch {
      toast.error("Delete failed");
    }
  };

  const goToPage = (page) => {
    if (page < 1 || page > pagination.totalPages) return;
    fetchstocks(page);
  };

  useEffect(() => {
    fetchstocks(1);
    fetchUoms();
  }, []);

  const fetchUoms = async () => {
    try {
      const res = await axios.get("/uoms/all-uoms");
      setUoms(res.data.data || []);
    } catch {
      toast.error("Failed to load UOMs");
    }
  };

  const data = (data) => {
    return data.map((e) => ({
      skuCode: e.skuCode || "",
      itemName: e.itemName || "",
      description: e.description || "",
      stockUOM: e.stockUOM?.unitName || "",
      stockQty: e.stockQty || 0,
      availableQty: e.availableQty || 0,
      damagedQty: e.damagedQty || 0,
      moq: e.moq || 0,
      amount: e.amount || 0,
    }));
  };

  const handleExport = async () => {
    try {
      setDownloading(true);

      let exportData = [];

      if (exportScope === "current" || exportScope === "filtered") {
        exportData = data(stocks);
        generateExportFile(exportData); // Synchronous export
        setDownloading(false);
      } else {
        // Export all: fetch full data from backend first
        const res = await axios.get("/stocks/get-all-merged", {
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
      exportToExcel(data, "Stock");
    } else {
      exportStockToPDF(data);
    }
  };

  return (
    <div className="relative p-2 mt-4 md:px-4 max-w-[99vw] mx-auto overflow-x-hidden">
      <h2 className="text-xl sm:text-2xl font-bold mb-4 text-primary">
        Stock <span className="text-primary">({stocks.length})</span>
      </h2>

      <div className="flex flex-wrap gap-4 items-stretch sm:items-center justify-between mb-6">
        <div className="relative w-full sm:w-80">
          <FiSearch className="absolute left-2 top-2 text-primary" />
          <input
            type="text"
            placeholder="Search Stock"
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
        <div className="flex flex-wrap gap-4 items-center ">
          <select
            value={filters.type}
            onChange={(e) => setFilters({ ...filters, type: e.target.value })}
            className="border border-primary rounded px-2 py-1.5 text-sm"
          >
            <option value="">All Types</option>
            <option value="RM">RM</option>
            <option value="SFG">SFG</option>
            <option value="FG">FG</option>
          </select>
          <select
            value={filters.uom}
            onChange={(e) => setFilters({ ...filters, uom: e.target.value })}
            className="border border-primary rounded px-2 py-1.5 text-sm"
          >
            <option value="">All UOM</option>
            {uoms.map((u) => (
              <option key={u._id} value={u.unitName}>
                {u.unitName}
              </option>
            ))}
          </select>
          <div>
            <label htmlFor="From Date">From : </label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) =>
                setFilters({ ...filters, fromDate: e.target.value })
              }
              className="border border-primary rounded px-2 py-1.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="To Date">To : </label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) =>
                setFilters({ ...filters, toDate: e.target.value })
              }
              className="border border-primary rounded px-2 py-1.5 text-sm"
            />
          </div>
          {/* <button
            disabled={
              filters.type == "" &&
              filters.fromDate == "" &&
              filters.toDate == "" &&
              filters.uom == ""
            }
            onClick={() => fetchstocks(1)}
            className="bg-primary hover:bg-[#b38a37] disabled:hover:bg-primary/50 disabled:bg-primary/50 disabled:cursor-not-allowed text-[#292926] font-semibold px-4 py-1.5 rounded transition duration-200 cursor-pointer"
          >
            Apply Filters
          </button> */}
          <button
            disabled={
              filters.type == "" &&
              filters.fromDate == "" &&
              filters.toDate == "" &&
              filters.uom == ""
            }
            onClick={handleResetFilters}
            className="bg-primary hover:bg-primary/80 disabled:bg-primary/50  disabled:cursor-not-allowed text-secondary font-semibold px-4 py-1.5 rounded transition duration-200 cursor-pointer"
          >
            Reset Filters
          </button>{" "}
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
        </div>
      </div>

      {formOpen && (
        <AddStockModal
          onClose={() => setFormOpen(false)}
          onAdded={fetchstocks}
        />
      )}
      <div className="flex justify-end">
        <p className="text-red-600 font-bold text-sm">
          {overallInventoryValue ? `TotalAmount : ₹${overallInventoryValue}` : ""}
        </p>
      </div>
      <div className="grid gap-3 md:hidden">
        {stocks.map((stock) => (
          <MobileMasterCard
            key={`${stock.itemId}-${stock.warehouse}`}
            title={stock.itemName}
            image={stock.attachments}
            subtitle={`${stock.skuCode || "No SKU"} · ${stock.warehouse || "No warehouse"}`}
            status={
              Number(stock.availableQty || 0) < Number(stock.moq || 0)
                ? "Low Stock"
                : "Available"
            }
            fields={[
              { label: "Type", value: stock.type || "-" },
              { label: "Warehouse", value: stock.warehouse || "-" },
              {
                label: "Stock",
                value: `${Number(stock.stockQty || 0).toFixed(3)} ${stock.stockUOM || ""}`,
              },
              {
                label: "Available",
                value: Number(stock.availableQty || 0).toFixed(3),
              },
              {
                label: "Damaged",
                value: Number(stock.damagedQty || 0).toFixed(3),
              },
              { label: "MOQ", value: Number(stock.moq || 0).toFixed(3) },
              {
                label: "Rate",
                value: `₹${Number(stock.rate || 0).toFixed(3)}`,
              },
              {
                label: "Inventory Value",
                value: `₹${Number(stock.inventoryTotalAmount || 0).toFixed(3)}`,
              },
            ]}
            actions={
              hasPermission("Stock", "update") && stock.availableQty > 0
                ? [
                    {
                      label: "Transfer Stock",
                      onClick: () => {
                        setSelectedItem(stock);
                        setOpenTransferModal(true);
                      },
                    },
                  ]
                : []
            }
          />
        ))}
      </div>
      <div className="hidden overflow-x-auto rounded border border-primary shadow-sm md:block">
        <table className="min-w-full text-[11px]">
          <thead className="bg-primary text-secondary text-left whitespace-nowrap">
            <tr>
              <th className="px-2 py-1.5">#</th>
              <th className="px-2 py-1.5">Image</th>
              <th className="px-2 py-1.5">Type</th>
              <th className="px-2 py-1.5">Warehouse</th>
              <th className="px-2 py-1.5">Sku Code</th>
              <th className="px-2 py-1.5">Item Name</th>
              <th className="px-2 py-1.5">Description</th>
              <th className="px-2 py-1.5">Stock UOM</th>
              <th className="px-2 py-1.5">Stock Qty</th>
              <th className="px-2 py-1.5">Available Qty</th>
              <th className="px-2 py-1.5">Damaged Qty</th>
              <th className="px-2 py-1.5">MOQ</th>
              <th className="px-2 py-1.5">GST (%)</th>
              <th className="px-2 py-1.5">Rate</th>
              {/* <th className="px-2 py-1.5">Net Amount</th> */}
              {/* <th className="px-2 py-1.5">GST Amount</th> */}
              <th className="px-2 py-1.5">Total Amount</th>
              <th className="px-2 py-1.5">Issued Qty</th>
              <th className="px-2 py-1.5">Issued Amount</th>
              <th className="px-2 py-1.5">Damage Loss</th>
              <th className="px-2 py-1.5">Inventory Value</th>

              <th className="px-2 py-1.5">Transfer</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <TableSkeleton rows={pagination.limit} columns={Array(16).fill({})} />
            ) : (
              <>
                {stocks.map((stock, index) => (
                  <tr
                    key={index}
                    className={`border-t text-[11px] border-primary whitespace-nowrap
                ${stock.availableQty < stock.moq
                        ? "bg-red-300 hover:bg-red-200"
                        : stock.availableQty === stock.moq
                          ? "bg-yellow-200 hover:bg-yellow-100"
                          : "hover:bg-gray-50"
                      }
              `}
                  >
                    {/* SR NO */}
                    <td className="px-2 border-r border-primary">
                      {Number(pagination.currentPage - 1) *
                        Number(pagination.limit) +
                        index +
                        1}
                    </td>

                    {/* ATTECHMENT */}
                    <td className="px-2 border-r border-primary">
                      {stock.attachments?.length > 0 ? (
                        <img
                          src={stock.attachments[0].fileUrl}
                          alt="item"
                          className="w-10 h-10 object-cover rounded border"
                        />
                      ) : (
                        "-"
                      )}
                    </td>


                    {/* TYPE */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-gray-200 text-gray-800 rounded">
                        {stock.type || "-"}
                      </span>
                    </td>

                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      {stock.warehouse || "-"}
                    </td>

                    {/* SKU */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-indigo-100 text-indigo-800 rounded">
                        {stock.skuCode}
                      </span>
                    </td>

                    {/* ITEM NAME */}
                    <td className="px-2 py-1.5 border-r border-primary text-left max-w-[220px]">
                      <span
                        className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-900 rounded truncate block"
                        title={stock.itemName}
                      >
                        {stock.itemName}
                      </span>
                    </td>

                    {/* DESCRIPTION */}
                    <td className="px-2 py-1.5 border-r border-primary text-left max-w-[200px]">
                      <span
                        className="px-2 py-0.5 text-[11px] bg-gray-50 text-gray-700 rounded truncate block"
                        title={stock.description}
                      >
                        {stock.description || "-"}
                      </span>
                    </td>

                    {/* UOM */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      {stock.stockUOM ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-primary text-white rounded">
                          {stock.stockUOM}
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>


                    {/* STOCK QTY */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-bold bg-gray-100 text-gray-800 rounded">
                        {Number(stock.stockQty || 0).toFixed(3)}
                      </span>
                    </td>

                    {/* AVAILABLE */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-bold bg-green-100 text-green-800 rounded">
                        {Number(stock.availableQty || 0).toFixed(3)}
                      </span>
                    </td>

                    {/* DAMAGED */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-red-100 text-red-700 rounded">
                        {Number(stock.damagedQty || 0).toFixed(3)}
                      </span>
                    </td>

                    {/* MOQ */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-yellow-100 text-yellow-800 rounded">
                        {Number(stock.moq || 0).toFixed(3)}
                      </span>
                    </td>

                    {/* GST */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-grey-900 text-grey-800 rounded">
                        {Number(stock.gst || 0).toFixed(3)}%
                      </span>
                    </td>

                    {/* RATE */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-800 rounded">
                        ₹{Number(stock.rate || 0).toFixed(3)}
                      </span>
                    </td>


                    {/* NET */}
                    {/* <td className="px-2 border-r border-primary">
                      {Number(stock.baseAmount || 0).toFixed(3)}
                    </td> */}

                    {/* GST AMT */}
                    {/* <td className="px-2 border-r border-primary">
                      {Number(stock.gstAmount || 0).toFixed(3)}
                    </td> */}

                    {/* TOTAL (GRN VALUE) */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-100 text-blue-800 rounded">
                        ₹{Number(stock.grnTotalAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </td>

                    {/* ISSUED QTY */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-orange-100 text-orange-800 rounded">
                        {Number(stock.issuedQty || 0).toFixed(3)}
                      </span>
                    </td>

                    {/* ISSUED AMOUNT */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-orange-100 text-orange-900 rounded">
                        ₹{Number(stock.issuedAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </td>

                    {/* DAMAGE LOSS */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-semibold bg-red-100 text-red-800 rounded">
                        ₹{Number(stock.damageAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </td>

                    {/* INVENTORY VALUE */}
                    <td className="px-2 py-1.5 border-r border-primary text-left">
                      <span className="px-2 py-0.5 text-[11px] font-bold bg-green-100 text-green-900 rounded">
                        ₹{Number(stock.inventoryTotalAmount || 0).toLocaleString("en-IN")}
                      </span>
                    </td>



                    <td className="px-2 text-center">
                      {hasPermission("Stock", "update") &&
                      Number(stock.availableQty || 0) > 0 ? (
                        <button
                          type="button"
                          className="cursor-pointer text-primary hover:text-blue-600"
                          title="Transfer RM Stock"
                          onClick={() => {
                            setSelectedItem(stock);
                            setOpenTransferModal(true);
                          }}
                        >
                          <TbTransfer className="text-lg" />
                        </button>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}

                {stocks.length === 0 && (
                  <tr>
                    <td colSpan="20" className="text-center py-4 text-gray-500">
                      No stocks found.
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>


      {/* {barcodeModalOpen && selectedStock && (
        <LabelPrint
          stock={selectedStock}
          onClose={() => setBarcodeModalOpen(false)}
        />
      )} */}

      {openTransferModal && selectedItem && (
        <StockTransfer
          item={selectedItem}
          onTransfer={() => {
            fetchstocks();
            setOpenTransferModal(false);
          }}
          onClose={() => setOpenTransferModal(false)}
        />
      )}

      <PaginationControls
        currentPage={pagination.currentPage}
        totalPages={pagination.totalPages}
        entriesPerPage={pagination.limit}
        totalResults={pagination.totalResults}
        onEntriesChange={(limit) => {
          setPagination((prev) => ({ ...prev, limit, currentPage: 1 }));
          fetchstocks(1, limit);
        }}
        onPageChange={(page) => {
          setPagination((prev) => ({ ...prev, currentPage: page }));
          fetchstocks(page, pagination.limit);
        }}
      />
    </div>
  );
};

export default StockRegister;
