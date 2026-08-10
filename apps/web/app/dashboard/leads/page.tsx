"use client";

import { useState } from "react";
import { Header } from "@/components/layout/header";
import { LeadsToolbar } from "@/components/leads/leads-toolbar";
import { LeadsTable } from "@/components/leads/leads-table";
import { LeadForm } from "@/components/leads/lead-form";
import { ExcelImportDialog } from "@/components/leads/excel-import-dialog";
import { useLeadsStore } from "@/store/leads.store";
import type { ILead } from "@outreach/shared";

export default function LeadsPage() {
  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const { addLead, setPage } = useLeadsStore();

  function handleLeadCreated(lead: ILead) {
    addLead(lead);
  }

  return (
    <>
      <Header title="Leads" description="Manage your outreach pipeline" />
      <div className="flex-1 p-4 sm:p-6 space-y-4 max-w-[1400px]">
        <LeadsToolbar onAddLead={() => setShowForm(true)} onImport={() => setShowImport(true)} />
        <LeadsTable />
        <LeadForm
          open={showForm}
          onOpenChange={setShowForm}
          onSuccess={handleLeadCreated}
        />
        <ExcelImportDialog
          open={showImport}
          onOpenChange={setShowImport}
          onSuccess={() => setPage(1)}
        />
      </div>
    </>
  );
}
