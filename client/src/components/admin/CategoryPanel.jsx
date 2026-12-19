import { useState } from "react";
import toast from "react-hot-toast";
import { Pencil } from "lucide-react";
import ToggleStatusButton from "./ToggleStatusButton";
import Button from "../ui/Button";
import StatusBadge from "./StatusBadge";
import { createCategory, updateCategory } from "../../services/catalogService";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200";

const CategoryPanel = ({ categories, onChanged }) => {
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");

  const nameExists = (name, ignoreId) =>
    categories.some(
      (c) => c._id !== ignoreId && c.name.toLowerCase() === name.toLowerCase()
    );

  const handleAdd = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return toast.error("Category name is required");
    if (nameExists(name)) return toast.error("This category already exists");

    setAdding(true);
    try {
      await createCategory({ name });
      toast.success("Category added");
      setNewName("");
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not add category");
    } finally {
      setAdding(false);
    }
  };

  const handleRename = async (category) => {
    const name = editName.trim();
    if (!name) return toast.error("Category name is required");
    if (nameExists(name, category._id)) return toast.error("This category already exists");

    try {
      await updateCategory(category._id, { name });
      toast.success("Category renamed");
      setEditingId(null);
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not rename category");
    }
  };

  const handleToggle = async (category) => {
    const status = category.status === "Active" ? "Inactive" : "Active";
    try {
      await updateCategory(category._id, { status });
      toast.success(`Category ${status === "Active" ? "activated" : "deactivated"}`);
      onChanged();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update category");
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category name (e.g. Plumbing)"
          className={inputClass}
        />
        <Button
          type="submit"
          disabled={adding}
          className="shrink-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {adding ? "Adding..." : "Add category"}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {categories.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-10 text-center text-slate-500">
                  No categories yet. Add your first one above.
                </td>
              </tr>
            )}
            {categories.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3">
                  {editingId === c._id ? (
                    <div className="flex max-w-sm gap-2">
                      <input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className={inputClass}
                        autoFocus
                      />
                      <Button onClick={() => handleRename(c)}>Save</Button>
                      <Button variant="outline" onClick={() => setEditingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <span className="font-medium text-slate-900">{c.name}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={c.status} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      className="gap-1.5 px-3 py-1.5"
                      onClick={() => {
                        setEditingId(c._id);
                        setEditName(c.name);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Rename
                    </Button>
                    <ToggleStatusButton
  active={c.status === "Active"}
  onClick={() => handleToggle(c)}
/>
                
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CategoryPanel;