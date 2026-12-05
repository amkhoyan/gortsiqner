"use client";

import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import { useLiteral } from "@/lib/use-literal";

function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** The editor's rendered content as a standalone HTML file. */
export function editorHtmlDocument(innerHtml: string): string {
  const body = DOMPurify.sanitize(innerHtml, { FORBID_ATTR: ["contenteditable", "spellcheck", "data-lexical-text", "data-lexical-decorator"] });
  return `<!doctype html>\n<html>\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Document</title>\n</head>\n<body>\n${body}\n</body>\n</html>\n`;
}

export function ImportExport() {
  const [editor] = useLexicalComposerContext();
  const L = useLiteral();

  const handleExportHtml = () => {
    const root = editor.getRootElement();
    if (!root) return;
    download(editorHtmlDocument(root.innerHTML), "text/html", "document.html");
  };

  const handleExport = async () => {
    const json = editor.getEditorState().toJSON();
    download(JSON.stringify(json, null, 2), "application/json", "editor-state.json");
  };

  const handleImport = async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      try {
        const state = JSON.parse(text);
        editor.setEditorState(editor.parseEditorState(state));
      } catch {}
    };
    input.click();
  };

  return (
    <div className="flex gap-2">
      <Button variant="outline" size="sm" onClick={handleImport}>
        {L("Import JSON")}
      </Button>
      <Button variant="outline" size="sm" onClick={handleExport}>
        {L("Export JSON")}
      </Button>
      <Button size="sm" onClick={handleExportHtml} data-testid="export-html">
        {L("Export HTML")}
      </Button>
    </div>
  );
}

export default ImportExport;
