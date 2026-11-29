// أيقونات SVG موحدة (مرسومة بخطوط على مساحة 24×24)
const PATHS = {
  search: ["M4 10.5a6.5 6.5 0 1 0 13 0a6.5 6.5 0 1 0-13 0", "M15.5 15.5L21 21"],
  palette: ["M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200c-.6-1.400.3-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z", "M7.5 11h.01", "M10 7.500h.01", "M14.5 7.500h.01"],
  home: ["M4 11l8-7 8 7", "M6 10v10h12V10", "M10 20v-6h4v6"],
  map: ["M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z", "M9 4v14", "M15 6v14"],
  check: ["M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z", "M8 12l3 3 5-6"],
  timer: ["M4.5 13.5a7.5 7.5 0 1 0 15 0a7.5 7.5 0 1 0-15 0", "M12 9.5v4l2.5 2", "M9.5 3h5"],
  repeat: ["M4 11V9a3 3 0 0 1 3-3h12", "M16 3l3 3-3 3", "M20 13v2a3 3 0 0 1-3 3H5", "M8 21l-3-3 3-3"],
  book: ["M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5c2-1.5 5-2 8-1.5v-14c-3-.5-6 0-8 1.5z", "M12 6v14"],
  note: ["M6 3h8l5 5v13H6z", "M14 3v5h5", "M9 13h7", "M9 17h5"],
  target: ["M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0", "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0", "M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0"],
  flask: ["M9 3h6", "M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3", "M7.5 15h9"],
  link: ["M4 6a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0", "M15 18a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0", "M9 6h5a3.5 3.5 0 0 1 3.5 3.5v6"],
  bookmark: ["M6 4h12v17l-6-4-6 4z"],
  code: ["M8 7l-5 5 5 5", "M16 7l5 5-5 5", "M14 4l-4 16"],
  rocket: ["M12 3c4 2.5 5 7 4 12H8c-1-5 0-9.5 4-12z", "M8 12l-3 3v4l3-2", "M16 12l3 3v4l-3-2", "M10.5 9a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0", "M12 18v3"],
  bug: ["M8 11a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0z", "M9.5 6.5a2.5 2.5 0 0 1 5 0", "M4 9l4 3", "M20 9l-4 3", "M3 15h5", "M16 15h5", "M5 21l4-4", "M19 21l-4-4"],
  chart: ["M4 4v16h16", "M8 16v-4", "M12 16V8", "M16 16v-6"],
  briefcase: ["M4 8h16v12H4z", "M9 8V5h6v3", "M4 13h16"],
  mic: ["M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z", "M5 11a7 7 0 0 0 14 0", "M12 18v3", "M9 21h6"],
  sliders: ["M4 7h9", "M17 7h3", "M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0", "M4 17h3", "M11 17h9", "M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0"],
  sun: ["M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0", "M12 2v3", "M12 19v3", "M2 12h3", "M19 12h3", "M5 5l2 2", "M17 17l2 2", "M19 5l-2 2", "M7 17l-2 2"],
  moon: ["M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"],
  logout: ["M10 4H5v16h5", "M14 8l4 4-4 4", "M18 12H9"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  bolt: ["M13 2L5 14h6l-1 8 9-13h-6z"],
};

const NS = "http://www.w3.org/2000/svg";

export function icon(name, className = "") {
  const svg = document.createElementNS(NS, "svg");
  const attrs = {
    viewBox: "0 0 24 24", width: 18, height: 18, fill: "none", stroke: "currentColor",
    "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round",
    "aria-hidden": "true", class: `nav-ico ${className}`.trim(),
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v);
  for (const d of PATHS[name] ?? PATHS.bolt) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    path.setAttribute("pathLength", "1");
    svg.append(path);
  }
  return svg;
}