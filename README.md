# PDFNest

Free PDF, image and file tools that run in the browser. Live site: **[getpdfnest.com](https://getpdfnest.com)**

The 42 tools are plain HTML, CSS and JavaScript. A file you open is processed on your own device and is not uploaded. A service worker keeps a tool available offline after it has been opened once (tested with Merge PDF and Compress PDF). The one exception is Translate PDF, which sends the text of the document (not the file) to a translation service.

## Tools

**Organize PDF**

- [Merge PDF](https://getpdfnest.com/tools/merge-pdf.html): combine PDFs into one
- [Split PDF](https://getpdfnest.com/tools/split-pdf.html): extract or split pages
- [Organize PDF](https://getpdfnest.com/tools/organize-pdf.html): reorder, rotate, delete pages
- [Remove Pages](https://getpdfnest.com/tools/remove-pdf-pages.html): delete pages from a PDF
- [Rotate PDF](https://getpdfnest.com/tools/rotate-pdf.html): rotate pages permanently
- [Crop PDF](https://getpdfnest.com/tools/crop-pdf.html): trim PDF page margins
- [Page Numbers](https://getpdfnest.com/tools/page-numbers.html): add page numbers

**Edit & sign**

- [Edit PDF](https://getpdfnest.com/tools/edit-pdf.html): annotate, draw, sign a PDF
- [Sign PDF](https://getpdfnest.com/tools/sign-pdf.html): add your signature to a PDF
- [Watermark PDF](https://getpdfnest.com/tools/watermark-pdf.html): stamp text on pages
- [Flatten PDF](https://getpdfnest.com/tools/flatten-pdf.html): lock form fields into the page
- [PDF Metadata](https://getpdfnest.com/tools/pdf-metadata.html): view, edit or strip properties
- [Translate PDF](https://getpdfnest.com/tools/translate-pdf.html): translate PDF text

**Optimize & secure**

- [Compress PDF](https://getpdfnest.com/tools/compress-pdf.html): shrink PDF file size
- [OCR PDF](https://getpdfnest.com/tools/ocr-pdf.html): make a scanned PDF searchable
- [Protect PDF](https://getpdfnest.com/tools/protect-pdf.html): add a password to a PDF
- [Unlock PDF](https://getpdfnest.com/tools/unlock-pdf.html): remove a PDF password
- [PDF to Black & White](https://getpdfnest.com/tools/grayscale-pdf.html): grayscale or B&W PDF

**Convert from PDF**

- [PDF to JPG](https://getpdfnest.com/tools/pdf-to-jpg.html): pages into images
- [PDF to PNG](https://getpdfnest.com/tools/pdf-to-png.html): pages to PNG images
- [PDF to Image](https://getpdfnest.com/tools/pdf-to-image.html): PDF pages to JPG/PNG
- [PDF to Text](https://getpdfnest.com/tools/pdf-to-text.html): extract text from a PDF
- [PDF to PowerPoint](https://getpdfnest.com/tools/pdf-to-ppt.html): convert PDF to PPTX slides
- [PDF to HTML](https://getpdfnest.com/tools/pdf-to-html.html): convert a PDF to HTML

**Convert to PDF**

- [JPG to PDF](https://getpdfnest.com/tools/jpg-to-pdf.html): images into a PDF
- [Image to PDF](https://getpdfnest.com/tools/image-to-pdf.html): JPG/PNG/WebP to PDF
- [PNG to PDF](https://getpdfnest.com/tools/png-to-pdf.html): PNG images into a PDF
- [Word to PDF](https://getpdfnest.com/tools/word-to-pdf.html): convert DOCX to PDF
- [Excel to PDF](https://getpdfnest.com/tools/excel-to-pdf.html): convert XLSX/CSV to PDF
- [HTML to PDF](https://getpdfnest.com/tools/html-to-pdf.html): convert HTML to a PDF
- [HTM to PDF](https://getpdfnest.com/tools/htm-to-pdf.html): convert a .htm file to PDF
- [Markdown to PDF](https://getpdfnest.com/tools/markdown-to-pdf.html): markdown into a PDF

**Images & files**

- [Compress Image](https://getpdfnest.com/tools/compress-image.html): shrink JPG/PNG/WebP size
- [Resize Image](https://getpdfnest.com/tools/resize-image.html): resize by pixels or percent
- [Convert Image](https://getpdfnest.com/tools/convert-image.html): JPG/PNG/WebP converter
- [Crop Image](https://getpdfnest.com/tools/crop-image.html): crop a photo or screenshot
- [Rotate Image](https://getpdfnest.com/tools/rotate-image.html): rotate & flip JPG/PNG/WebP
- [Image to Text](https://getpdfnest.com/tools/image-to-text.html): OCR images & scans to text
- [Image to HTML](https://getpdfnest.com/tools/image-to-html.html): OCR an image into HTML
- [HTML Editor](https://getpdfnest.com/tools/html-editor.html): live HTML editor & preview
- [Create ZIP](https://getpdfnest.com/tools/zip-files.html): zip files or a folder
- [Unzip](https://getpdfnest.com/tools/unzip-files.html): open a ZIP & extract files

## How it is built

- `index.html`, `tools/*.html`, `blog/*/index.html`: static pages, no build step.
- `assets/js/site.js`: header, footer and the tool list shared by every page.
- `assets/js/pdf-tools.js`: shared helpers for reading files, progress and downloads.
- `sw.js`: service worker that keeps the tools available offline.
- PDF work uses pdf-lib and pdf.js, ZIP files use JSZip, text recognition uses Tesseract.js. They load from public CDNs.

## Run it locally

Serve the folder with any static file server and open it in a browser, for example:

```
python -m http.server 8000
```

## Guides and test results

The [blog](https://getpdfnest.com/blog/) has how-to guides and measured results from running the tools on test files, for example the [PDF compression test](https://getpdfnest.com/blog/pdf-compression-test/).
