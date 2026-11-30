import React from "react";
import {
  FaArrowCircleRight,
  FaPauseCircle,
  FaPlayCircle,
} from "react-icons/fa";
import { Tooltip } from "react-tooltip";
import StageModal from "./StageModal";
import MobileMasterCard from "../MobileMasterCard.jsx";
import PropTypes from "prop-types";

// 🔹 Stage order with new "Pasting" stage after Printing
const STAGE_ORDER = [
  "Material Issue",
  "Cutting",
  "Printing",
  "Pasting", // 🔹 NEW optional stage
  "Stitching",
  "Checking",
  "Completed",
];

const JobDetails = ({ MI, filter, fetchMis }) => {
  const [openStageModal, setOpenStageModal] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [selectedItems, setSelectedItems] = React.useState([]);
  const [bulkAction, setBulkAction] = React.useState(null);

  const filteredDetails = MI.itemDetails || [];

  // ✅ Helper: get stage based on filter
  const getStageByFilter = (item, filter) => {
    if (!item.stages || item.stages.length === 0) {
      return { stage: "Material Issue", status: "Pending" };
    }
    if (filter === "production") {
      return item.stages[item.stages.length - 1];
    }

    const filterStage = filter === "outside" ? "Cutting" : filter;
    const filterIndex = STAGE_ORDER.findIndex(
      (s) => s.toLowerCase() === filterStage.toLowerCase()
    );

    const lastStage = item.stages[item.stages.length - 1];
    const lastStageIndex = STAGE_ORDER.findIndex(
      (s) => s.toLowerCase() === lastStage.stage.toLowerCase()
    );

    if (lastStageIndex === filterIndex) return lastStage;
    if (lastStageIndex < filterIndex) return lastStage;
    return { stage: STAGE_ORDER[filterIndex], status: "Completed" };
  };

  // ✅ Check if item is in the current filter stage
  const isInFilterStage = (item) => {
    if (filter === "production") return true;
    const stage = getStageByFilter(
      item,
      filter === "outside" ? "Cutting" : filter
    );
    return (
      stage &&
      stage.stage.toLowerCase() ===
        (filter === "outside" ? "cutting" : filter.toLowerCase())
    );
  };

  // ✅ Determine items to display
  const showAll =
    filteredDetails.some((item) => isInFilterStage(item)) ||
    filter === "production";
  const displayedItems = showAll
    ? filteredDetails
    : filteredDetails.filter(isInFilterStage);

  // ✅ Determine if all displayed items are in the same stage (for bulk actions)
  const allSameStage = displayedItems.every(
    (item) =>
      getStageByFilter(item, filter).stage ===
      getStageByFilter(displayedItems[0], filter).stage
  );

  const handleCheckboxChange = (itemId) => {
    setSelectedItems((prev) =>
      prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    const eligibleItems = displayedItems
      .filter(
        (item) =>
          isInFilterStage(item) &&
          getStageByFilter(item, filter).status !== "Completed" &&
          !(
            filter.toLowerCase() === "cutting" &&
            item.jobWorkType === "Outside Company"
          )
      )
      .map((i) => i._id);
    setSelectedItems(
      selectedItems.length === eligibleItems.length ? [] : eligibleItems
    );
  };

  const handleBulkAction = (action) => {
    if (selectedItems.length === 0) return;
    setBulkAction(action);
    setSelectedItem(null);
    setOpenStageModal(true);
  };

  // ✅ Allowed bulk actions
  const allowedActions = (items, filter) => {
    if (!items || items.length === 0 || filter === "production")
      return { start: false, pause: false, next: false };

    const eligibleItems = items.filter(
      (item) =>
        isInFilterStage(item) &&
        getStageByFilter(item, filter).status !== "Completed" &&
        !(
          filter.toLowerCase() === "cutting" &&
          item.jobWorkType === "Outside Company"
        )
    );

    if (eligibleItems.length === 0)
      return { start: false, pause: false, next: false };

    const statuses = eligibleItems.map(
      (item) => getStageByFilter(item, filter).status
    );

    return {
      start: statuses.some((s) => s === "Yet to Start" || s === "Paused"),
      pause: statuses.every((s) => s === "In Progress"),
      next: statuses.every((s) => s === "In Progress"),
    };
  };

  const actions = allowedActions(displayedItems, filter);

  const fmt = (val) => {
    if (val === "N/A" || val === null || val === undefined) return "-";
    const num = Number(val);
    if (isNaN(num)) return val; // if it's text, return as-is
    return parseFloat(num.toFixed(3)); // removes trailing zeros
  };

  const openItemAction = (item, stage, action) => {
    setSelectedItem({ ...item, action, stage: stage.stage });
    setBulkAction(null);
    setOpenStageModal(true);
  };

  return (
    <div className="bg-white border border-primary rounded shadow p-2 md:px-4 md:pt-3 md:pb-4 md:mx-2 mb-2 text-[11px] text-black whitespace-normal md:whitespace-nowrap">
      {/* Header + Bulk Actions */}
      <div className="flex items-center justify-between mb-2">
        <div className="font-bold text-primary text-[14px] underline underline-offset-4 capitalize">
          Product Details ({filter})
        </div>

        {filter !== "production" &&
          selectedItems.length > 0 &&
          allSameStage && (
            <div className="flex gap-2 text-sm">
              {actions.start && (
                <FaPlayCircle
                  className="cursor-pointer text-primary hover:text-green-600"
                  data-tooltip-id="statusTip"
                  data-tooltip-content="Start / Resume Selected"
                  onClick={() => handleBulkAction("start")}
                />
              )}
              {actions.pause && (
                <FaPauseCircle
                  className="cursor-pointer text-primary hover:text-orange-600"
                  data-tooltip-id="statusTip"
                  data-tooltip-content="Pause Selected"
                  onClick={() => handleBulkAction("pause")}
                />
              )}
              {actions.next && (
                <FaArrowCircleRight
                  className="cursor-pointer text-primary hover:text-blue-600"
                  data-tooltip-id="statusTip"
                  data-tooltip-content="Next Stage"
                  onClick={() => handleBulkAction("next")}
                />
              )}
            </div>
          )}
      </div>

      <div className="grid gap-3 md:hidden">
        {displayedItems.map((item) => {
          const stage = getStageByFilter(item, filter);
          if (!stage) return null;
          const inStage = isInFilterStage(item);
          const isOutsideCutting = filter.toLowerCase() === "cutting" && item.jobWorkType === "Outside Company";
          const canAct = filter !== "production" && inStage && stage.status !== "Completed" && !isOutsideCutting && ((filter.toLowerCase() !== "stitching" && filter.toLowerCase() !== "checking") || allSameStage);
          const itemActions = [];
          if (canAct && (stage.status === "Yet to Start" || stage.status === "Paused")) itemActions.push({ label: stage.status === "Paused" ? "Resume" : "Start", onClick: () => openItemAction(item, stage, "start") });
          if (canAct && stage.status === "In Progress") itemActions.push({ label: "Pause", onClick: () => openItemAction(item, stage, "pause"), tone: "danger" }, { label: "Next", onClick: () => openItemAction(item, stage, "next") });
          const selectable = filter !== "production" && allSameStage && canAct;
          return <MobileMasterCard key={item._id} title={item.itemId?.itemName || "Unnamed item"} image={item.itemId?.attachments || item.itemId?.files || item.itemId?.file} subtitle={item.itemId?.skuCode || "No SKU"} status={stage.status === "Completed" ? stage.status : `${stage.stage} - ${stage.status}`} selected={selectedItems.includes(item._id)} onSelect={selectable ? () => handleCheckboxChange(item._id) : undefined} fields={[{label:"Type",value:item.type||"-"},{label:"Part",value:item.partName||"-"},{label:"Size",value:`${fmt(item.height)} × ${fmt(item.width)}`},{label:"Quantity",value:item.grams?fmt(item.weight):fmt(item.qty)},{label:"Location",value:item.itemId?.location?.locationId||"-"},{label:"Cutting",value:item.cuttingType||"-"}]} actions={itemActions} />;
        })}
        {displayedItems.length === 0 && <p className="py-4 text-center text-sm text-gray-500">No product details available.</p>}
      </div>

      {/* Desktop table */}
      <table className="hidden w-full text-[11px] border text-left md:table">
        <thead className="bg-primary/70">
          <tr>
            {filter !== "production" && allSameStage && (
              <th className="px-2 py-1 border-r border-primary flex gap-1">
                <input
                  type="checkbox"
                  checked={
                    selectedItems.length ===
                      displayedItems.filter(
                        (item) =>
                          isInFilterStage(item) &&
                          getStageByFilter(item, filter).status !==
                            "Completed" &&
                          !(
                            filter.toLowerCase() === "cutting" &&
                            item.jobWorkType === "Outside Company"
                          )
                      ).length &&
                    displayedItems.filter(
                      (item) =>
                        isInFilterStage(item) &&
                        getStageByFilter(item, filter).status !== "Completed" &&
                        !(
                          filter.toLowerCase() === "cutting" &&
                          item.jobWorkType === "Outside Company"
                        )
                    ).length > 0
                  }
                  onChange={handleSelectAll}
                  className="accent-black"
                />
              </th>
            )}
            <th className="px-2 py-1 border-r border-primary">S. No.</th>
            <th className="px-2 py-1 border-r border-primary">Sku Code</th>
            <th className="px-2 py-1 border-r border-primary">Item Name</th>
            {filter !== "production" && (
              <>
                <th className="px-2 py-1 border-r border-primary">Type</th>
                <th className="px-2 py-1 border-r border-primary">Location</th>
              </>
            )}
            <th className="px-2 py-1 border-r border-primary">Part Name</th>
            <th className="px-2 py-1 border-r border-primary">Height</th>
            <th className="px-2 py-1 border-r border-primary">Width</th>
            <th className="px-2 py-1 border-r border-primary">Quantity</th>
            {filter !== "printing" && filter !== "stitching" && (
              <th className="px-2 py-1 border-r border-primary">
                Cutting Type
              </th>
            )}
            {filter === "production" && (
              <th className="px-2 py-1 border-r border-primary">
                Latest Stage
              </th>
            )}
            <th className="px-2 py-1 border-r border-primary">Status</th>
            {filter !== "production" && (
              <th className="px-2 py-1 border-r border-primary">Actions</th>
            )}
          </tr>
        </thead>
        <tbody>
          {displayedItems.length > 0 ? (
            displayedItems.map((item, idx) => {
              const stage = getStageByFilter(item, filter);
              if (!stage) return null;

              const inStage = isInFilterStage(item);
              const isOutsideCutting =
                filter.toLowerCase() === "cutting" &&
                item.jobWorkType === "Outside Company";

              const statusLabel =
                stage.status === "Completed"
                  ? stage.status
                  : `${stage.stage} - ${stage.status}`;

              return (
                <tr
                  key={item._id}
                  className={`border-b border-primary ${
                    !inStage || stage.status === "Completed" || isOutsideCutting
                      ? "bg-gray-100 text-gray-500"
                      : ""
                  }`}
                >
                  {filter !== "production" && allSameStage && (
                    <td className="px-2 py-1 border-r border-primary accent-primary">
                      {!isOutsideCutting && (
                        <input
                          type="checkbox"
                          checked={selectedItems.includes(item._id)}
                          onChange={() => handleCheckboxChange(item._id)}
                          disabled={!inStage || stage.status === "Completed"}
                        />
                      )}
                    </td>
                  )}
                  <td className="px-2 py-1 border-r border-primary">
                    {idx + 1}
                  </td>
                  <td className="px-2 py-1 border-r border-primary">
                    {item.itemId.skuCode || "-"}
                  </td>
                  <td className="px-2 py-1 border-r border-primary">
                    {item.itemId.itemName || "-"}
                  </td>
                  {filter !== "production" && (
                    <>
                      <td className="px-2 py-1 border-r border-primary">
                        {item.type || "-"}
                      </td>
                      <td className="px-2 py-1 border-r border-primary">
                        {item.itemId.location?.locationId || "-"}
                      </td>
                    </>
                  )}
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
                      ? `${fmt(item.weight)}`
                      : `${fmt(item.qty)}` || "-"}
                  </td>
                  {filter !== "printing" && filter !== "stitching" && (
                    <td className="px-2 py-1 border-r border-primary">
                      {item.cuttingType || "-"}
                    </td>
                  )}
                  {filter === "production" && (
                    <td className="px-2 py-1 border-r border-primary font-semibold">
                      {stage.stage}
                    </td>
                  )}
                  <td className="px-2 py-1 border-r border-primary">
                    <span
                      className={`${
                        stage?.status?.includes("Yet")
                          ? "bg-gray-200"
                          : stage?.status?.includes("In Progress")
                          ? "bg-yellow-200"
                          : stage?.status?.includes("Paused")
                          ? "bg-orange-200"
                          : stage?.status?.includes("Completed")
                          ? "bg-green-200"
                          : "bg-gray-100"
                      } py-0.5 px-1 rounded font-bold`}
                    >
                      {statusLabel}
                    </span>
                  </td>
                  {filter !== "production" && (
                    <td className="px-2 py-1 flex gap-1 text-[12px]">
                      {!isOutsideCutting &&
                        (filter.toLowerCase() === "stitching" ||
                        filter.toLowerCase() === "checking"
                          ? allSameStage
                          : true) && (
                          <>
                            {inStage && stage.status === "Yet to Start" && (
                              <FaPlayCircle
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Start"
                                className="cursor-pointer text-primary hover:text-green-600"
                                onClick={() => {
                                  setSelectedItem({
                                    ...item,
                                    action: "start",
                                    stage: stage.stage,
                                  });
                                  setBulkAction(null);
                                  setOpenStageModal(true);
                                }}
                              />
                            )}
                            {inStage && stage.status === "Paused" && (
                              <FaPlayCircle
                                data-tooltip-id="statusTip"
                                data-tooltip-content="Resume"
                                className="cursor-pointer text-primary hover:text-green-600"
                                onClick={() => {
                                  setSelectedItem({
                                    ...item,
                                    action: "start",
                                    stage: stage.stage,
                                  });
                                  setBulkAction(null);
                                  setOpenStageModal(true);
                                }}
                              />
                            )}
                            {inStage && stage.status === "In Progress" && (
                              <>
                                <FaPauseCircle
                                  data-tooltip-id="statusTip"
                                  data-tooltip-content="Pause"
                                  className="cursor-pointer text-primary hover:text-red-600"
                                  onClick={() => {
                                    setSelectedItem({
                                      ...item,
                                      action: "pause",
                                      stage: stage.stage,
                                    });
                                    setBulkAction(null);
                                    setOpenStageModal(true);
                                  }}
                                />
                                <FaArrowCircleRight
                                  data-tooltip-id="statusTip"
                                  data-tooltip-content="Next Stage"
                                  className="cursor-pointer text-primary hover:text-blue-600"
                                  onClick={() => {
                                    setSelectedItem({
                                      ...item,
                                      action: "next",
                                      stage: stage.stage,
                                    });
                                    setBulkAction(null);
                                    setOpenStageModal(true);
                                  }}
                                />
                              </>
                            )}
                          </>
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
                  )}
                </tr>
              );
            })
          ) : (
            <tr>
              <td className="px-2 py-1 text-center" colSpan={12}>
                No product details available.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {/* StageModal */}
      <StageModal
        open={openStageModal}
        onClose={() => setOpenStageModal(false)}
        item={selectedItem}
        items={
          bulkAction
            ? displayedItems.filter((i) => selectedItems.includes(i._id))
            : []
        }
        bulkAction={bulkAction}
        fetchData={fetchMis}
        miId={MI._id}
        MI={MI}
      />
    </div>
  );
};

export default JobDetails;

JobDetails.propTypes = {
  MI: PropTypes.shape({ _id: PropTypes.string, itemDetails: PropTypes.arrayOf(PropTypes.object) }).isRequired,
  filter: PropTypes.string.isRequired,
  fetchMis: PropTypes.func.isRequired,
};
