"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { Download, Eye, FileText } from "lucide-react";
import { formatDate } from "@/lib/formatDate";
import { updatePaperInCache } from "@/hooks/usePaper";
import { updatePaperInLists } from "@/hooks/usePapers";
import { trackDownload } from "@/lib/trackDownload";
import type { Paper } from "@/types/paper";

export default function PaperCard({ paper }: { paper: Paper }) {
  async function handleDownload() {
    try {
      await trackDownload(paper.id);
      updatePaperInLists(paper.id, (currentPaper) => ({
        ...currentPaper,
        downloadCount: currentPaper.downloadCount + 1,
      }));
      updatePaperInCache(paper.id, (currentPaper) => ({
        ...currentPaper,
        downloadCount: currentPaper.downloadCount + 1,
      }));
      window.open(paper.pdfUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Download failed");
    }
  }

  return (
    <article className="fade-in-up lift-on-hover glass-panel glass-panel-interactive flex h-full flex-col justify-between p-5">
      <div>
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-white/10 text-teal-100">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold leading-6 text-stone-50">
          {paper.title}
        </h3>
        <p className="mt-2 text-sm text-stone-300">
          Uploaded {formatDate(paper.uploadedAt)}
        </p>
        <p className="mt-1 text-sm text-stone-400">
          {paper.downloadCount} downloads
        </p>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href={`/viewer/${paper.id}`} className="button-secondary">
          <Eye className="h-4 w-4" aria-hidden="true" />
          Preview
        </Link>
        <button type="button" className="button-primary" onClick={handleDownload}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download
        </button>
      </div>
    </article>
  );
}
