// Counts refer to studies in the linked releases, not people or individual images.
// ENHANCE.PET: https://doi.org/10.1038/s41597-026-07218-y
// Per-cohort terms: https://github.com/ENHANCE-PET/MOOSE/blob/main/DATA_CARD.md
export const datasets = [
  {
    slug: "enhance",
    name: "ENHANCE.PET 1.6k",
    studies: 1683,
    tracer: "¹⁸F-FDG",
    labels: "130 anatomical regions",
    paper: "https://doi.org/10.1038/s41597-026-07218-y",
    terms: "https://github.com/ENHANCE-PET/MOOSE/blob/main/DATA_CARD.md",
    summary:
      "Whole-body FDG PET/CT images with organ and tissue labels derived from CT.",
    format: "NIfTI",
    access: "ScienceDB",
    href: "https://doi.org/10.57760/sciencedb.34150",
    colour: "#d9e3ce",
  },
  {
    slug: "fdg",
    name: "autoPET FDG",
    studies: 1014,
    tracer: "¹⁸F-FDG",
    labels: "Tumour segmentation masks",
    paper: "https://doi.org/10.1038/s41597-022-01718-3",
    summary: "FDG PET/CT images and tumour segmentation labels from Tübingen.",
    format: "DICOM",
    access: "TCIA",
    href: "https://www.cancerimagingarchive.net/collection/fdg-pet-ct-lesions/",
    colour: "var(--rose)",
  },
  {
    slug: "psma",
    name: "autoPET PSMA",
    studies: 597,
    tracer: "¹⁸F-PSMA-1007 · ⁶⁸Ga-PSMA-11",
    labels: "Tumour segmentation masks",
    paper: "https://doi.org/10.1038/s41597-026-07821-z",
    summary: "PSMA PET/CT images and tumour segmentation labels from Munich.",
    format: "DICOM",
    access: "TCIA",
    href: "https://www.cancerimagingarchive.net/collection/psma-pet-ct-lesions/",
    colour: "var(--sky)",
  },
];
