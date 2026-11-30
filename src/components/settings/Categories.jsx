import { useEffect, useState } from "react";
import axios from "../../utils/axios";
import { FiEdit2, FiTrash2 } from "react-icons/fi";
import { toast } from "react-hot-toast";
import { useCategories } from "../../context/CategoryContext";

export default function Categories() {
  const [categories, setCategories] = useState([]); // { name: '', type: '' }
  const [newCategory, setNewCategory] = useState("");
  const [categoryType, setCategoryType] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editType, setEditType] = useState("");
  const [loading, setLoading] = useState(false);

  const categoryTypes = ["H x W x Q", "Q", "G x Q", "W x Q"];

  const { refreshCategories } = useCategories();

  // Fetch categories from backend
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/settings/categories");
      setCategories(res.data.categories || []);
    } catch (err) {
      console.error(err);
      toast.error("Failed to fetch categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Add new category
  const addCategory = async () => {
    if (!newCategory.trim()) return toast.error("Category name is required");
    try {
      const res = await axios.post("/settings/categories", {
        name: newCategory,
        type: categoryType,
      });
      setCategories(res.data.categories);
      setNewCategory("");
      setCategoryType("");
      toast.success("Category added ✅");
      await refreshCategories();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to add category");
    }
  };

  // Edit category
  const startEdit = (cat) => {
    setEditingCategory(cat.name);
    setEditValue(cat.name);
    setEditType(cat.type);
  };

  const saveEdit = async () => {
    if (!editValue.trim()) return toast.error("Category name is required");
    try {
      const res = await axios.put("/settings/categories", {
        oldName: editingCategory,
        newName: editValue,
        newType: editType,
      });
      setCategories(res.data.categories);
      setEditingCategory(null);
      setEditValue("");
      setEditType("");
      toast.success("Category updated ✅");
      await refreshCategories();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to update category");
    }
  };

  const cancelEdit = () => {
    setEditingCategory(null);
    setEditValue("");
    setEditType("");
  };

  // Delete category
  const deleteCategory = async (cat) => {
    if (!window.confirm("Are you sure you want to delete this category?"))
      return;
    try {
      const res = await axios.delete(
        `/settings/categories/${cat.name}/${cat.type}`
      );
      console.log("res", res);

      setCategories(res.data.categories);
      toast.success("Category deleted ✅");
      await refreshCategories();
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete category");
    }
  };

  return (
    <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 shadow-md sm:p-6">
      <h2 className="text-xl font-semibold text-primary mb-4">Categories</h2>

      {/* Add Category */}
      <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center">
        <input
          className="border border-gray-300 rounded px-3 py-1 w-full focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
          placeholder="New Category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
        />
        <select
          value={categoryType}
          onChange={(e) => setCategoryType(e.target.value)}
          className="border border-gray-300 rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary"
        >
          {" "}
          <option key="" value="">
            Select Type
          </option>
          {categoryTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <button
          onClick={addCategory}
          className="bg-primary text-secondary font-medium px-5 py-1 rounded hover:bg-primary/80 transition"
        >
          Add
        </button>
      </div>

      {/* Categories Table */}
      <div className="grid gap-3 md:hidden">{categories?.map((cat)=><div key={cat.name} className="rounded-xl border border-primary/40 p-3">{editingCategory===cat.name?<div className="grid gap-2"><input value={editValue} onChange={(e)=>setEditValue(e.target.value)} className="rounded-xl border border-primary px-3 py-2"/><select value={editType} onChange={(e)=>setEditType(e.target.value)} className="rounded-xl border border-primary px-3 py-2">{categoryTypes.map((type)=><option key={type}>{type}</option>)}</select><div className="flex gap-2"><button onClick={saveEdit} className="min-h-11 flex-1 rounded-xl bg-primary font-bold text-secondary">Save</button><button onClick={cancelEdit} className="min-h-11 flex-1 rounded-xl bg-gray-100 font-bold">Cancel</button></div></div>:<div className="flex items-center justify-between gap-3"><div><p className="font-bold text-secondary">{cat.name}</p><p className="text-sm text-gray-500">{cat.type}</p></div><div className="flex gap-2"><button onClick={()=>startEdit(cat)} className="grid h-11 w-11 place-items-center rounded-xl bg-blue-50 text-blue-600"><FiEdit2/></button><button onClick={()=>deleteCategory(cat)} className="grid h-11 w-11 place-items-center rounded-xl bg-red-50 text-red-600"><FiTrash2/></button></div></div>}</div>)}</div>
      <div className="hidden overflow-x-auto rounded border border-primary shadow-sm md:block">
        <table className="w-full text-sm">
          <thead className="bg-primary text-secondary">
            <tr>
              <th className="px-2 py-1 text-left">#</th>
              <th className="px-2 py-1 text-left">Category Name</th>
              <th className="px-2 py-1 text-left">Type</th>
              <th className="px-2 py-1 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="4" className="px-2 py-2 text-center text-gray-500">
                  Loading...
                </td>
              </tr>
            ) : categories?.length === 0 ? (
              <tr>
                <td
                  colSpan="4"
                  className="px-2 py-2 text-center text-gray-500 italic "
                >
                  No categories found
                </td>
              </tr>
            ) : (
              categories?.map((cat, i) => (
                <tr
                  key={cat.name}
                  className="hover:bg-gray-50 transition border-t border-primary"
                >
                  <td className="px-2 py-1 border-r border-primary">{i + 1}</td>
                  <td className="px-2 py-1 border-r border-primary">
                    {editingCategory === cat.name ? (
                      <input
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="border border-primary rounded px-2 py-1 w-full focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                      />
                    ) : (
                      cat.name
                    )}
                  </td>
                  <td className="px-2 py-1 border-r border-primary">
                    {editingCategory === cat.name ? (
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value)}
                        className="border border-primary rounded px-2 py-1 w-full focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary"
                      >
                        {categoryTypes.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    ) : (
                      cat.type
                    )}
                  </td>
                  <td className="px-2 py-1 flex gap-2">
                    {editingCategory === cat.name ? (
                      <>
                        <button
                          onClick={saveEdit}
                          className="text-green-600 hover:text-green-800 font-medium"
                        >
                          Save
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="text-gray-500 hover:text-gray-700 font-medium"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(cat)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          onClick={() => deleteCategory(cat)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <FiTrash2 />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
