import type { ReactNode } from "react";

import { isImagePath } from "@/lib/fileOps";
import type { FileNode } from "@/types";

import HtmlViewer from "./HtmlViewer";
import ImageViewer from "./ImageViewer";
import MarkdownViewer from "./MarkdownViewer";
import MonacoViewer from "./MonacoViewer";
import OfficeEditor from "./OfficeEditor";
import {
  CadPreviewViewer,
  CsvGrid,
  DxfInBrowser,
  LazyViewer,
  PdfViewer,
} from "./LazyViewer";
import { isOfficePath } from "./officeEditorContract";
import {
  NoPreview,
  PreviewResolving,
  TooLargeToPreview,
} from "./TooLargeToPreview";
import {
  HTML_MAX_PREVIEW_BYTES,
  IMAGE_MAX_PREVIEW_BYTES,
  PDF_MAX_PREVIEW_BYTES,
  SHEET_MAX_PREVIEW_BYTES,
  TEXT_MAX_PREVIEW_BYTES,
} from "./previewLimits";

type ViewerPick = {
  render: () => ReactNode;
  maxPreviewBytes: number | null;
};

function chooseViewer(file: FileNode): ViewerPick {
  const name = file.name.toLowerCase();

  if (isImagePath(name))
    return {
      render: () => <ImageViewer key={file.path} file={file} />,
      maxPreviewBytes: IMAGE_MAX_PREVIEW_BYTES,
    };
  if (name.endsWith(".pdf"))
    return {
      render: () => (
        <LazyViewer key={file.path} path={file.path}>
          <PdfViewer file={file} />
        </LazyViewer>
      ),
      maxPreviewBytes: PDF_MAX_PREVIEW_BYTES,
    };
  if (name.endsWith(".html") || name.endsWith(".htm"))
    return {
      render: () => <HtmlViewer key={file.path} file={file} />,
      maxPreviewBytes: HTML_MAX_PREVIEW_BYTES,
    };
  if (isOfficePath(name))
    return {
      render: () => <OfficeEditor key={file.path} file={file} />,
      maxPreviewBytes: null,
    };
  if (name.endsWith(".csv"))
    return {
      render: () => (
        <LazyViewer key={file.path} path={file.path}>
          <CsvGrid file={file} />
        </LazyViewer>
      ),
      maxPreviewBytes: SHEET_MAX_PREVIEW_BYTES,
    };
  if (name.endsWith(".dxf"))
    return {
      render: () => (
        <LazyViewer key={file.path} path={file.path}>
          <CadPreviewViewer
            file={file}
            fallback={<DxfInBrowser file={file} />}
          />
        </LazyViewer>
      ),
      maxPreviewBytes: null,
    };
  if (name.endsWith(".md") || name.endsWith(".markdown"))
    return {
      render: () => <MarkdownViewer file={file} />,
      maxPreviewBytes: TEXT_MAX_PREVIEW_BYTES,
    };

  // CAD and BIM models and videos: binary, with no viewer here; never opened
  // as text.
  if (
    /\.(nwd|nwc|nwf|ifc|rvt|rfa|dwg|dgn|dwf|dwfx|mp4|m4v|mov|webm|mkv|avi|mpg|mpeg|wmv|3gp)$/.test(
      name,
    )
  )
    return {
      render: () => <NoPreview key={file.path} file={file} />,
      maxPreviewBytes: null,
    };

  return {
    render: () => <MonacoViewer file={file} />,
    maxPreviewBytes: TEXT_MAX_PREVIEW_BYTES,
  };
}

export function pickViewer(file: FileNode | null | undefined): ReactNode {
  if (!file) return null;
  const pick = chooseViewer(file);
  if (pick.maxPreviewBytes !== null) {
    if (file.sizeUnknown) return <PreviewResolving key={file.path} />;
    if (file.size > pick.maxPreviewBytes)
      return (
        <TooLargeToPreview
          key={file.path}
          file={file}
          limitBytes={pick.maxPreviewBytes}
        />
      );
  }
  return pick.render();
}
