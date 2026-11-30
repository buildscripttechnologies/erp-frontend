import MobileMasterCard from "../MobileMasterCard.jsx";
import JobDetails from "./JobDetails.jsx";
import PropTypes from "prop-types";

export default function MobileJobCards({
  jobs,
  stage,
  filter,
  expandedId,
  setExpandedId,
  fetchJobs,
  getStatus,
  getActions,
}) {
  return (
    <div className="grid gap-3 md:hidden">
      {jobs.map((job) => (
        <MobileMasterCard
          key={job._id}
          title={job.prodNo || job.bomNo}
          image={job.bom?.file || job.bom?.files || job.bom?.attachments}
          subtitle={`${job.bom?.productName || "No product"}${job.bom?.partyName?.customerName ? ` · ${job.bom.partyName.customerName}` : ""}`}
          status={getStatus(job.itemDetails || [], stage, job)}
          fields={[
            { label: "BOM No", value: job.bomNo || "-" },
            { label: "Created", value: job.createdAt ? new Date(job.createdAt).toLocaleDateString("en-IN") : "-" },
            { label: "Updated", value: job.updatedAt ? new Date(job.updatedAt).toLocaleDateString("en-IN") : "-" },
            { label: "Created By", value: job.createdBy?.fullName || "-" },
          ]}
          actions={getActions?.(job) || []}
          expanded={expandedId === job._id}
          onView={() => setExpandedId(expandedId === job._id ? null : job._id)}
        >
          <JobDetails MI={job} filter={filter} fetchMis={fetchJobs} />
        </MobileMasterCard>
      ))}
    </div>
  );
}

MobileJobCards.propTypes = {
  jobs: PropTypes.arrayOf(PropTypes.object).isRequired, stage: PropTypes.string.isRequired,
  filter: PropTypes.string.isRequired, expandedId: PropTypes.string,
  setExpandedId: PropTypes.func.isRequired, fetchJobs: PropTypes.func.isRequired,
  getStatus: PropTypes.func.isRequired, getActions: PropTypes.func,
};
