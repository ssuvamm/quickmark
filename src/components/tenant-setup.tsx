"use client";

import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { cn, fieldInput, focusRing, primaryButton } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { toast } from "sonner";
import { Building2, Plus, ArrowRight, Users } from "lucide-react";

export function TenantSetup() {
  const tenants = useQuery(api.tenants.getTenants);
  const createTenant = useMutation(api.tenants.createTenant);
  const setCurrentTenant = useAppStore((s) => s.setCurrentTenant);
  const setCurrentMember = useAppStore((s) => s.setCurrentMember);

  const [mode, setMode] = useState<"select" | "create">("select");
  const [orgName, setOrgName] = useState("");
  const [adminName, setAdminName] = useState("");
  const [creating, setCreating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (mode === "create") inputRef.current?.focus();
  }, [mode]);

  function handleSelectTenant(tenant: Doc<"tenants">) {
    setCurrentTenant({
      _id: tenant._id,
      name: tenant.name,
      slug: tenant.slug,
    });
  }

  async function handleCreate() {
    const name = orgName.trim();
    const admin = adminName.trim();
    if (!name || !admin || creating) return;

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!slug) {
      toast.error("Organization name needs at least one letter or number");
      return;
    }

    setCreating(true);
    try {
      const result = await createTenant({ name, slug, adminName: admin });
      setCurrentTenant({ _id: result.tenantId, name, slug });
      setCurrentMember({ _id: result.memberId, name: admin, role: "admin" });
    } catch (e) {
      // Convex wraps server errors with request ids and stack text, so match on
      // the known case rather than dumping the raw message into the toast.
      const raw = e instanceof Error ? e.message : "";
      toast.error(
        raw.includes("slug already taken")
          ? "An organization with that name already exists"
          : "Failed to create organization"
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <Building2 className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">QuickMark HRMS</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "select"
              ? "Choose an organization to continue"
              : "Set up your organization"}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex gap-2" role="group" aria-label="Sign in or create">
          {(
            [
              { id: "select", label: "Sign In" },
              { id: "create", label: "New Org" },
            ] as const
          ).map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setMode(id)}
              aria-pressed={mode === id}
              className={cn(
                "flex-1 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer",
                focusRing,
                mode === id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-card border border-border text-muted-foreground hover:border-primary/30"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Create Mode */}
        {mode === "create" && (
          <div className="space-y-3 p-4 rounded-2xl bg-card border border-border">
            <div>
              <label htmlFor="org-name" className="text-xs text-muted-foreground mb-1 block">
                Organization Name
              </label>
              <input
                id="org-name"
                ref={inputRef}
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="e.g. Acme Corp"
                className={fieldInput}
              />
            </div>
            <div>
              <label htmlFor="admin-name" className="text-xs text-muted-foreground mb-1 block">
                Your Name (Admin)
              </label>
              <input
                id="admin-name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="e.g. Jane Smith"
                className={fieldInput}
              />
            </div>
            <button
              onClick={handleCreate}
              disabled={creating || !orgName.trim() || !adminName.trim()}
              className={cn(primaryButton, "w-full py-2.5")}
            >
              {creating ? (
                "Creating..."
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Create Organization
                </>
              )}
            </button>
          </div>
        )}

        {/* Select Mode */}
        {mode === "select" && (
          <div className="space-y-2">
            {tenants === undefined ? (
              <div className="text-center py-8 text-sm text-muted-foreground">
                Loading...
              </div>
            ) : tenants.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <Users className="w-8 h-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  No organizations yet. Create one to get started.
                </p>
              </div>
            ) : (
              tenants.map((t) => (
                <button
                  key={t._id}
                  onClick={() => handleSelectTenant(t)}
                  className={cn(
                    "w-full flex items-center justify-between p-3 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer group",
                    focusRing
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                      {t.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-sm">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.slug}</p>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
