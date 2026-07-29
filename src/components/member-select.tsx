"use client";

import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";
import { cn, focusRing } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import { Users, ArrowRight, Shield, User } from "lucide-react";

export function MemberSelect() {
  const currentTenant = useAppStore((s) => s.currentTenant);
  const setCurrentMember = useAppStore((s) => s.setCurrentMember);
  const setCurrentTenant = useAppStore((s) => s.setCurrentTenant);

  const members = useQuery(
    api.members.getMembers,
    currentTenant ? { tenantId: currentTenant._id } : "skip"
  );

  function handleSelect(member: Doc<"members">) {
    setCurrentMember({
      _id: member._id,
      name: member.name,
      role: member.role,
      department: member.department,
    });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <Users className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Who are you?</h1>
          <p className="text-sm text-muted-foreground">
            {currentTenant?.name}
          </p>
        </div>

        {/* Back */}
        <button
          onClick={() => setCurrentTenant(null)}
          className={cn(
            "text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer rounded",
            focusRing
          )}
        >
          &larr; Different organization
        </button>

        {/* Member list */}
        <div className="space-y-2">
          {members === undefined ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              Loading...
            </div>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center py-8 text-center">
              <User className="w-8 h-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">
                No members in this organization yet.
              </p>
            </div>
          ) : (
            members.map((m) => (
              <button
                key={m._id}
                onClick={() => handleSelect(m)}
                className={cn(
                  "w-full flex items-center justify-between p-3 rounded-2xl bg-card border border-border hover:border-primary/30 hover:shadow-sm transition-all cursor-pointer group",
                  focusRing
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary/20 to-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                    {m.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{m.name}</p>
                      {m.role === "admin" && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-medium">
                          <Shield className="w-2.5 h-2.5" />
                          Admin
                        </span>
                      )}
                    </div>
                    {m.department && (
                      <p className="text-xs text-muted-foreground">
                        {m.department}
                      </p>
                    )}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
