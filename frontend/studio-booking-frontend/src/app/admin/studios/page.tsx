"use client";
import React, { useEffect, useState } from "react";
import useAdminGuard from "../../../lib/useAdminGuard";
import { useAuth } from "../../../context/AuthContext";
import { apiJson } from "../../../lib/api";
import ModalConfirm from "../../components/ModalConfirm";
import { useToast } from "../../components/Toast";
import Pagination from "../../components/Pagination";

type Studio = {
  id?: number;
  name: string;
  description?: string;
  location?: string;
  price_per_hour?: number;
  image_url?: string;
  facilities?: string[];
  operating_hours?: string;
  is_active?: boolean;
};

type PaginationData = {
  current_page: number;
  page_size: number;
  total_pages: number;
  total_records: number;
};

export default function AdminStudiosPage() {
  useAdminGuard("/login");
  const { user, isAuthenticated } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<Studio[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [page, setPage] = useState(1);

  // modal/form state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Studio | null>(null);
  const [saving, setSaving] = useState(false);

  // delete confirm
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [targetDeleteId, setTargetDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        const data = await apiJson(`/api/studios?${params.toString()}`, { method: "GET" });
        if (mounted) {
          setItems(data?.data || []);
          setPagination(data?.pagination || null);
        }
      } catch (e: any) {
        const msg = e?.message || (e?.data ? JSON.stringify(e.data) : "Failed to load studios.");
        setError(msg);
        toast.push(String(msg), "error");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (isAuthenticated && user?.role === "admin") load();
    else setLoading(false);
    return () => { mounted = false; };
  }, [isAuthenticated, user, toast, page]);

  function openCreate() {
    setEditing({ name: "", description: "", location: "", price_per_hour: 0, image_url: "", facilities: [], operating_hours: "", is_active: true });
    setFormOpen(true);
  }

  function openEdit(s: Studio) {
    setEditing({ ...s, facilities: s.facilities || [], is_active: s.is_active ?? true });
    setFormOpen(true);
  }

  function openDelete(id: number) {
    setTargetDeleteId(id);
    setDeleteOpen(true);
  }

  async function saveStudio() {
    if (!editing) return;
    if (!editing.name) { toast.push("Name is required", "error"); return; }
    setSaving(true);
    try {
      const payload: any = {
        name: editing.name,
        description: editing.description,
        location: editing.location,
        price_per_hour: Number(editing.price_per_hour || 0),
        image_url: editing.image_url,
        facilities: Array.isArray(editing.facilities) ? editing.facilities : String(editing.facilities || "").split(",").map((s) => s.trim()).filter(Boolean),
        operating_hours: editing.operating_hours,
        is_active: editing.is_active ?? true,
      };

      if (editing.id) {
        // Use PATCH for partial update
        const data = await apiJson(`/api/studios/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        toast.push(data?.message || "Studio updated.", "success");
      } else {
        // create
        const data = await apiJson("/api/studios", { method: "POST", body: JSON.stringify(payload) });
        toast.push(data?.message || "Studio created.", "success");
      }
      // refresh list
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        const refreshed = await apiJson(`/api/studios?${params.toString()}`, { method: "GET" });
        setItems(refreshed?.data || []);
      } catch {}
      setFormOpen(false);
      setEditing(null);
    } catch (e: any) {
      const msg = e?.data ? JSON.stringify(e.data) : e?.message || "Save failed.";
      toast.push(String(msg), "error");
    } finally {
      setSaving(false);
    }
  }

  async function performDelete() {
    if (!targetDeleteId) return;
    setDeleting(true);
    try {
      const data = await apiJson(`/api/studios/${targetDeleteId}`, { method: "DELETE" });
      toast.push(data?.message || "Studio deleted.", "success");
      // refresh list
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        const refreshed = await apiJson(`/api/studios?${params.toString()}`, { method: "GET" });
        setItems(refreshed?.data || []);
      } catch {}
    } catch (e: any) {
      const msg = e?.data ? JSON.stringify(e.data) : e?.message || "Delete failed.";
      toast.push(String(msg), "error");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
      setTargetDeleteId(null);
    }
  }

  // Quick toggle is_active
  async function toggleActive(studio: Studio) {
    if (!studio.id) return;
    try {
      const newActive = !studio.is_active;
      const data = await apiJson(`/api/studios/${studio.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: newActive }),
      });
      toast.push(data?.message || `Studio ${newActive ? "activated" : "deactivated"}.`, "success");
      // refresh
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      const refreshed = await apiJson(`/api/studios?${params.toString()}`, { method: "GET" });
      setItems(refreshed?.data || []);
    } catch (e: any) {
      toast.push(e?.message || "Toggle failed.", "error");
    }
  }

  if (loading) return <main className="p-6">Loading studios...</main>;
  if (error) return <main className="p-6 text-red-600">{error}</main>;
  if (!user || user.role !== "admin") return <main className="p-6">Access denied.</main>;

  return (
    <main className="max-w-6xl mx-auto mt-8 px-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-semibold">Admin — Studios</h1>
        <div>
          <button onClick={openCreate} className="px-3 py-1 bg-green-600 text-white rounded">Create Studio</button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-gray-600">No studios found.</p>
      ) : (
        <>
          <ul className="grid gap-3">
            {items.map((s) => (
              <li key={s.id} className="bg-white border rounded p-3 flex flex-col md:flex-row md:justify-between md:items-center">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-medium">{s.name} {s.location ? `— ${s.location}` : ""}</div>
                    <span className={`text-xs px-2 py-0.5 rounded ${s.is_active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-600"}`}>
                      {s.is_active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div className="text-sm text-gray-500">{s.description}</div>
                  <div className="text-sm mt-2 font-semibold">{s.price_per_hour ? `Rp ${s.price_per_hour!.toLocaleString()}/hour` : ""}</div>
                </div>
                <div className="mt-3 md:mt-0 flex gap-2">
                  <button
                    onClick={() => toggleActive(s)}
                    className={`px-3 py-1 text-sm rounded ${s.is_active ? "bg-gray-500 text-white" : "bg-green-500 text-white"}`}
                  >
                    {s.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <button onClick={() => openEdit(s)} className="px-3 py-1 bg-indigo-600 text-white rounded">Edit</button>
                  <button onClick={() => openDelete(Number(s.id))} className="px-3 py-1 bg-red-500 text-white rounded">Delete</button>
                </div>
              </li>
            ))}
          </ul>

          {pagination && (
            <Pagination
              currentPage={pagination.current_page}
              totalPages={pagination.total_pages}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {/* Create/Edit modal */}
      <ModalConfirm
        open={formOpen}
        title={editing?.id ? "Edit Studio" : "Create Studio"}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onConfirm={saveStudio}
        loading={saving}
        confirmLabel={editing?.id ? "Save changes" : "Create"}
      >
        {editing && (
          <div className="space-y-3 text-sm">
            <label className="block">
              <div className="mb-1">Name</div>
              <input className="w-full px-3 py-2 border rounded" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </label>
            <label className="block">
              <div className="mb-1">Location</div>
              <input className="w-full px-3 py-2 border rounded" value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} />
            </label>
            <label className="block">
              <div className="mb-1">Price per hour</div>
              <input type="number" className="w-full px-3 py-2 border rounded" value={editing.price_per_hour || 0} onChange={(e) => setEditing({ ...editing, price_per_hour: Number(e.target.value) })} />
            </label>
            <label className="block">
              <div className="mb-1">Image URL</div>
              <input className="w-full px-3 py-2 border rounded" value={editing.image_url || ""} onChange={(e) => setEditing({ ...editing, image_url: e.target.value })} />
            </label>
            <label className="block">
              <div className="mb-1">Facilities (comma separated)</div>
              <input
                className="w-full px-3 py-2 border rounded"
                value={(editing.facilities || []).join(", ")}
                onChange={(e) => setEditing({ ...editing, facilities: e.target.value.split(",").map(s => s.trim()).filter(Boolean) })}
              />
            </label>
            <label className="block">
              <div className="mb-1">Operating hours</div>
              <input className="w-full px-3 py-2 border rounded" value={editing.operating_hours || ""} onChange={(e) => setEditing({ ...editing, operating_hours: e.target.value })} />
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={editing.is_active ?? true}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked })}
              />
              <span>Active</span>
            </label>
            <label className="block">
              <div className="mb-1">Description</div>
              <textarea className="w-full px-3 py-2 border rounded" rows={4} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
            </label>
          </div>
        )}
      </ModalConfirm>

      {/* Delete confirmation modal */}
      <ModalConfirm
        open={deleteOpen}
        title="Delete studio"
        onClose={() => { setDeleteOpen(false); setTargetDeleteId(null); }}
        onConfirm={performDelete}
        loading={deleting}
        confirmLabel="Yes, delete"
        cancelLabel="Cancel"
      >
        <p>Are you sure you want to delete this studio? This action cannot be undone.</p>
      </ModalConfirm>
    </main>
  );
}
