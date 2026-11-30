import { FiFileText, FiEdit2 } from "react-icons/fi";
import PropTypes from "prop-types";

// OrderTable.jsx
export function OrderTable({ title, columns, data }) {
  return (
    <div className="mt-6 rounded-2xl bg-white pb-3 shadow-md drop-shadow-sm">
      <h3 className="px-4 py-2 text-[#d8b76a] text-xl font-semibold ">
        {title}
      </h3>
      <div className="grid gap-3 px-3 md:hidden">{data.map((row,i)=><article key={i} className="rounded-xl border border-primary/40 p-3"><h4 className="truncate font-bold text-secondary">{row[0]??`${title} ${i+1}`}</h4><dl className="mt-2 grid grid-cols-2 gap-2">{row.slice(1).map((cell,j)=><div key={j} className="min-w-0"><dt className="truncate text-[10px] font-semibold uppercase text-gray-500">{columns[j+1]||`Field ${j+2}`}</dt><dd className="mt-0.5 truncate text-sm">{cell==="pdf"?<FiFileText className="text-primary"/>:cell==="action"?<FiEdit2 className="text-primary"/>:cell??"-"}</dd></div>)}</dl></article>)}{data.length===0&&<p className="py-4 text-center text-sm text-gray-500">No Data Found</p>}</div>
      <div className="hidden overflow-x-auto whitespace-nowrap md:block"><table className="min-w-full text-left text-sm">
        <thead className="border-y border-[#d8b76a]">
          <tr>
            {columns.map((col, idx) => (
              <th
                key={idx}
                className="px-4 py-2 text-xs text-black font-semibold"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length > 0 ? (
            <>
              {data.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-[#d8b76a]/40 hover:bg-gray-50 text-[12px]"
                >
                  {row.map((cell, j) => (
                    <td key={j} className="px-4 py-1">
                      {cell === "pdf" ? (
                        <FiFileText
                          className="text-[#d8b76a] font-extrabold text-base cursor-pointer"
                          title="View PDF"
                        />
                      ) : cell === "action" ? (
                        <FiEdit2
                          className="text-[#d8b76a] font-extrabold text-base cursor-pointer"
                          title="Edit"
                        />
                      ) : (
                        cell
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </>
          ) : (
            <tr>
              <td colSpan="100%" className="text-center py-4 text-gray-500">
                No Data Found
              </td>
            </tr>
          )}
        </tbody>
      </table></div>
    </div>
  );
}

OrderTable.propTypes = {
  title: PropTypes.string.isRequired,
  columns: PropTypes.arrayOf(PropTypes.node).isRequired,
  data: PropTypes.arrayOf(PropTypes.arrayOf(PropTypes.node)).isRequired,
};
