import { useEffect, useMemo, useState } from "react";
import axios from "../../utils/axios";
import { BeatLoader } from "react-spinners";
import toast from "react-hot-toast";
import PropTypes from "prop-types";

const StockTransfer = ({ item, onTransfer, onClose }) => {
  const [transferQty, setTransferQty] = useState("");
  const [toWarehouse, setToWarehouse] = useState("");
  const [fromLocation, setFromLocation] = useState(
    item.sourceLocation ? String(item.sourceLocation) : ""
  );
  const [toLocation, setToLocation] = useState("");
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [warehouses, setWarehouses] = useState([]);
  const [locations, setLocations] = useState([]);

  const fromWarehouse = item.warehouse || "";
  const availableQty = Number(item.availableQty) || 0;

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [companyResponse, locationResponse] = await Promise.all([
          axios.get("/settings/company-details"),
          axios.get("/locations/get-all?limit=10000&isActive=true"),
        ]);
        setWarehouses(companyResponse.data.warehouses || []);
        setLocations(locationResponse.data.data || []);
      } catch {
        toast.error("Failed to fetch warehouse/location details");
      }
    };
    fetchOptions();
  }, []);

  const targetLocations = useMemo(
    () =>
      locations.filter(
        (location) =>
          !(
            toWarehouse === fromWarehouse &&
            String(location._id) === String(fromLocation)
          )
      ),
    [locations, toWarehouse, fromWarehouse, fromLocation]
  );

  const handleTransfer = async () => {
    const quantity = Number(transferQty);
    if (
      !quantity ||
      quantity <= 0 ||
      !fromWarehouse ||
      !toWarehouse ||
      !fromLocation ||
      !toLocation ||
      !reason.trim()
    ) {
      toast.error("Please fill quantity, locations, warehouse and reason");
      return;
    }
    if (quantity > availableQty) {
      toast.error(
        `Only ${availableQty.toFixed(3)} stock is available in ${fromWarehouse}`
      );
      return;
    }
    if (
      fromWarehouse === toWarehouse &&
      String(fromLocation) === String(toLocation)
    ) {
      toast.error("Source and destination cannot be the same");
      return;
    }

    try {
      setLoading(true);
      const response = await axios.post("/stocks/transfer", {
        itemId: item.itemId,
        itemType: "RM",
        qty: quantity,
        fromWarehouse,
        toWarehouse,
        fromLocation,
        toLocation,
        reason: reason.trim(),
      });
      if (response.data.status === 403) {
        toast.error(response.data.message);
        return;
      }
      toast.success(
        `Stock transferred successfully (${response.data.data?.transferNo || ""})`
      );
      onTransfer?.();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Transfer failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 p-3 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-xl border border-primary bg-white p-5 shadow-xl">
        <h2 className="mb-1 text-lg font-semibold">
          Transfer RM Stock
        </h2>
        <p className="mb-4 text-sm text-gray-600">
          {item.skuCode} · {item.itemName}
        </p>

        <div className="mb-3 rounded-lg bg-primary/10 p-3 text-sm">
          <div className="flex justify-between gap-3">
            <span>From Warehouse</span>
            <strong>{fromWarehouse || "-"}</strong>
          </div>
          <div className="mt-1 flex justify-between gap-3">
            <span>Available Stock</span>
            <strong>
              {availableQty.toFixed(3)} {item.stockUOM || ""}
            </strong>
          </div>
        </div>

        <label className="text-sm font-medium">From Location</label>
        <select
          className="mb-3 mt-1 w-full rounded border border-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          value={fromLocation}
          onChange={(event) => setFromLocation(event.target.value)}
        >
          <option value="">Select source location</option>
          {locations.map((location) => (
            <option key={location._id} value={location._id}>
              {location.locationId} · Store {location.storeNo || "-"} · Bin{" "}
              {location.binNo || "-"}
            </option>
          ))}
        </select>

        <label className="text-sm font-medium">Transfer Quantity</label>
        <input
          placeholder="Enter quantity"
          type="number"
          min="0.001"
          step="0.001"
          max={availableQty}
          className="mb-3 mt-1 w-full rounded border border-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          value={transferQty}
          onChange={(event) => setTransferQty(event.target.value)}
        />

        <label className="text-sm font-medium">To Warehouse</label>
        <select
          className="mb-3 mt-1 w-full rounded border border-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          value={toWarehouse}
          onChange={(event) => {
            setToWarehouse(event.target.value);
            setToLocation("");
          }}
        >
          <option value="">Select destination warehouse</option>
          {warehouses.map((warehouse) => (
            <option key={warehouse.id || warehouse.name} value={warehouse.name}>
              {warehouse.name}
            </option>
          ))}
        </select>

        <label className="text-sm font-medium">To Location</label>
        <select
          className="mb-3 mt-1 w-full rounded border border-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          value={toLocation}
          onChange={(event) => setToLocation(event.target.value)}
          disabled={!toWarehouse}
        >
          <option value="">Select destination location</option>
          {targetLocations.map((location) => (
            <option key={location._id} value={location._id}>
              {location.locationId} · Store {location.storeNo || "-"} · Bin{" "}
              {location.binNo || "-"}
            </option>
          ))}
        </select>

        <label className="text-sm font-medium">Transfer Reason</label>
        <textarea
          rows={3}
          className="mt-1 w-full resize-none rounded border border-primary p-2 focus:outline-none focus:ring-2 focus:ring-primary"
          placeholder="Enter transfer reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            className="cursor-pointer rounded bg-gray-200 px-4 py-2"
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="flex cursor-pointer items-center justify-center gap-2 rounded bg-primary px-4 py-2 font-semibold text-secondary hover:bg-primary/80 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={handleTransfer}
            disabled={loading}
          >
            {loading ? <BeatLoader size={7} /> : "Transfer Stock"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default StockTransfer;

StockTransfer.propTypes = {
  item: PropTypes.shape({
    itemId: PropTypes.string,
    skuCode: PropTypes.string,
    itemName: PropTypes.string,
    warehouse: PropTypes.string,
    sourceLocation: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.object,
    ]),
    availableQty: PropTypes.number,
    stockUOM: PropTypes.string,
  }).isRequired,
  onTransfer: PropTypes.func,
  onClose: PropTypes.func.isRequired,
};
