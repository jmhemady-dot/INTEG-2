const paperSizes = [
  {
    label: "Office and North American",
    sizes: [
      { value: "Letter", label: "Letter / Short Bond (8.5 × 11 in)" },
      { value: "Long Bond", label: "Long Bond / US Folio (8.5 × 13 in)" },
      { value: "Legal", label: "Legal (8.5 × 14 in)" },
      { value: "Statement", label: "Statement / Half Letter (5.5 × 8.5 in)" },
      { value: "Executive", label: "Executive (7.25 × 10.5 in)" },
      { value: "Tabloid", label: "Tabloid / Ledger (11 × 17 in)" },
    ],
  },
  {
    label: "ISO A series",
    sizes: [
      ["A0", "841 × 1189"], ["A1", "594 × 841"], ["A2", "420 × 594"],
      ["A3", "297 × 420"], ["A4", "210 × 297"], ["A5", "148 × 210"],
      ["A6", "105 × 148"], ["A7", "74 × 105"], ["A8", "52 × 74"],
      ["A9", "37 × 52"], ["A10", "26 × 37"],
    ].map(([value, dimensions]) => ({ value, label: `${value} (${dimensions} mm)` })),
  },
  {
    label: "ISO B series",
    sizes: [
      ["B0", "1000 × 1414"], ["B1", "707 × 1000"], ["B2", "500 × 707"],
      ["B3", "353 × 500"], ["B4", "250 × 353"], ["B5", "176 × 250"],
      ["B6", "125 × 176"], ["B7", "88 × 125"], ["B8", "62 × 88"],
      ["B9", "44 × 62"], ["B10", "31 × 44"],
    ].map(([value, dimensions]) => ({ value, label: `${value} (${dimensions} mm)` })),
  },
  {
    label: "Photo paper",
    sizes: ["4 × 6", "5 × 7", "8 × 10", "8 × 12", "11 × 14", "12 × 18"]
      .map(size => ({ value: `Photo ${size.replaceAll(" ", "")}`, label: `${size} in` })),
  },
  {
    label: "Envelopes",
    sizes: [
      { value: "C4 Envelope", label: "C4 (229 × 324 mm)" },
      { value: "C5 Envelope", label: "C5 (162 × 229 mm)" },
      { value: "C6 Envelope", label: "C6 (114 × 162 mm)" },
      { value: "DL Envelope", label: "DL (110 × 220 mm)" },
      { value: "#10 Envelope", label: "#10 (4.125 × 9.5 in)" },
    ],
  },
];

const paperSizeValues = paperSizes.flatMap(group => group.sizes.map(size => size.value));

module.exports = { paperSizes, paperSizeValues };
