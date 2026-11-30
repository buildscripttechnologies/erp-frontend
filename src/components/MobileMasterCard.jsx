import { FiChevronDown, FiChevronUp, FiEdit, FiTrash2 } from "react-icons/fi";
import { TbRestore } from "react-icons/tb";
import PropTypes from "prop-types";

export default function MobileMasterCard({
  title,
  subtitle,
  status,
  fields = [],
  selected = false,
  onSelect,
  onView,
  expanded = false,
  onEdit,
  onDelete,
  onRestore,
  actions = [],
  image,
  imageAlt,
  children,
}) {
  const mediaItems = Array.isArray(image) ? image : image ? [image] : [];
  const imageItem = mediaItems.find((item) => {
    const url = typeof item === "string" ? item : item?.fileUrl || item?.url || item?.imageUrl;
    const mime = typeof item === "object" ? item?.mimeType || item?.fileType || item?.type : "";
    return typeof url === "string" && (String(mime).startsWith("image/") || /\.(avif|gif|jpe?g|png|svg|webp)(\?.*)?$/i.test(url));
  });
  const imageUrl = typeof imageItem === "string"
    ? imageItem
    : imageItem?.fileUrl || imageItem?.url || imageItem?.imageUrl;

  return (
    <article className="overflow-hidden rounded-2xl border border-primary/45 bg-white shadow-sm">
      <div className="p-4">
        <div className="flex items-start gap-3">
          {onSelect && (
            <input
              type="checkbox"
              checked={selected}
              onChange={onSelect}
              className="mt-1 h-5 w-5 shrink-0 accent-primary"
              aria-label={`Select ${title}`}
            />
          )}
          {imageUrl && (
            <img
              src={imageUrl}
              alt={imageAlt || (typeof title === "string" ? title : "Product")}
              loading="lazy"
              className="h-20 w-20 shrink-0 rounded-xl border border-primary/25 bg-gray-50 object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}
          <button
            type="button"
            onClick={onView}
            className="min-w-0 flex-1 text-left"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-secondary">
                  {title || "Untitled"}
                </h3>
                {subtitle && (
                  <p className="mt-0.5 line-clamp-2 text-sm text-gray-600">
                    {subtitle}
                  </p>
                )}
              </div>
              {status && (
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                    String(status).toLowerCase() === "active"
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {status}
                </span>
              )}
            </div>
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
          {fields.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {label}
              </dt>
              <dd className="mt-0.5 break-words text-sm font-medium text-secondary">
                {value ?? "-"}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4 flex items-center justify-end gap-2 border-t border-gray-100 pt-3">
          {actions.map(({ label, onClick, tone = "primary" }) => (
            <button key={label} type="button" onClick={onClick}
              className={`min-h-11 rounded-xl px-3 text-sm font-bold ${tone === "danger" ? "bg-red-50 text-red-700" : "bg-primary/25 text-secondary"}`}>
              {label}
            </button>
          ))}
          {onView && (
            <button
              type="button"
              onClick={onView}
              className="mr-auto flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-secondary active:bg-primary/20"
            >
              {expanded ? <FiChevronUp /> : <FiChevronDown />}
              {expanded ? "Less" : "Details"}
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600 active:bg-blue-100"
              aria-label={`Edit ${title}`}
            >
              <FiEdit size={19} />
            </button>
          )}
          {onRestore && (
            <button
              type="button"
              onClick={onRestore}
              className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700 active:bg-emerald-100"
              aria-label={`Restore ${title}`}
            >
              <TbRestore size={20} />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600 active:bg-red-100"
              aria-label={`Delete ${title}`}
            >
              <FiTrash2 size={19} />
            </button>
          )}
        </div>
      </div>
      {expanded && children && (
        <div className="border-t border-primary/25 bg-[#fdfcf8] p-4">
          {children}
        </div>
      )}
    </article>
  );
}

MobileMasterCard.propTypes = {
  title: PropTypes.node, subtitle: PropTypes.node, status: PropTypes.node,
  fields: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.node, value: PropTypes.node })),
  selected: PropTypes.bool, onSelect: PropTypes.func, onView: PropTypes.func,
  expanded: PropTypes.bool, onEdit: PropTypes.func, onDelete: PropTypes.func,
  onRestore: PropTypes.func,
  actions: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.node, onClick: PropTypes.func, tone: PropTypes.string })),
  image: PropTypes.oneOfType([PropTypes.string, PropTypes.object, PropTypes.array]),
  imageAlt: PropTypes.string,
  children: PropTypes.node,
};
