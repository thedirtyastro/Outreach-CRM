"use client";

import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Upload, Download, X, FileSpreadsheet, CheckCircle2, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImportResult {
  inserted: number;
  skipped: number;
  errors: { row: number; error: string }[];
}

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSuccess: () => void;
}

const TEMPLATE_HEADERS = [
  "name", "company", "designation", "industry", "email", "phone",
  "location", "bio", "platform", "status", "priority", "tags",
  "budget", "linkedin", "twitter", "github", "instagram", "website",
];

const SAMPLE_ROW = [
  "Jane Smith", "Acme Corp", "CEO", "SaaS", "jane@acme.com", "+1234567890",
  "New York", "Looking for web dev", "linkedin", "new", "medium", "saas,startup",
  "5000", "https://linkedin.com/in/jane", "", "", "", "",
];

function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, SAMPLE_ROW]);
  ws["!cols"] = TEMPLATE_HEADERS.map(() => ({ wch: 20 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Leads");
  XLSX.writeFile(wb, "leads-import-template.xlsx");
}

export function ExcelImportDialog({ open, onOpenChange, onSuccess }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setFile(null);
    setResult(null);
    setError(null);
  }

  function handleClose(v: boolean) {
    if (!loading) { reset(); onOpenChange(v); }
  }

  function pickFile(f: File) {
    if (!f.name.match(/\.(xlsx|xls)$/i)) { setError("Please upload an .xlsx or .xls file"); return; }
    setFile(f);
    setError(null);
    setResult(null);
  }

  async function handleImport() {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/leads/import", { method: "POST", body: fd });
      const json = await res.json();
      if (!json.success) { setError(json.error ?? "Import failed"); return; }
      setResult(json.data as ImportResult);
      onSuccess();
    } catch {
      setError("Network error — please try again");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            Import Leads from Excel
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Download template */}
          <div className="flex items-center justify-between p-3 rounded-lg border border-dashed border-border bg-muted/30">
            <div>
              <p className="text-sm font-medium">Download Template</p>
              <p className="text-xs text-muted-foreground">Pre-formatted .xlsx with all columns</p>
            </div>
            <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-1.5 shrink-0">
              <Download className="w-3.5 h-3.5" />
              Template
            </Button>
          </div>

          {/* Drop zone */}
          {!result && (
            <div
              className={cn(
                "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer",
                dragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
                file && "border-primary/60 bg-primary/5"
              )}
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files[0]; if (f) pickFile(f); }}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) pickFile(f); }}
              />
              {file ? (
                <div className="flex items-center justify-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-primary" />
                  <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
                  <button
                    className="text-muted-foreground hover:text-foreground"
                    onClick={(e) => { e.stopPropagation(); reset(); }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm font-medium">Drop your Excel file here</p>
                  <p className="text-xs text-muted-foreground mt-1">or click to browse — .xlsx / .xls</p>
                </>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Result */}
          {result && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20 text-green-600 dark:text-green-400 text-sm">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  <strong>{result.inserted}</strong> lead{result.inserted !== 1 ? "s" : ""} imported
                  {result.skipped > 0 && <>, <strong>{result.skipped}</strong> skipped</>}
                </span>
              </div>
              {result.errors.length > 0 && (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-border text-xs divide-y divide-border">
                  {result.errors.map((e) => (
                    <div key={e.row} className="flex gap-2 px-3 py-1.5 text-muted-foreground">
                      <span className="shrink-0 font-medium">Row {e.row}</span>
                      <span>{e.error}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => handleClose(false)} disabled={loading}>
              {result ? "Close" : "Cancel"}
            </Button>
            {!result && (
              <Button onClick={handleImport} disabled={!file || loading} className="gap-1.5">
                {loading ? (
                  <><span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Importing…</>
                ) : (
                  <><Upload className="w-3.5 h-3.5" />Import</>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
